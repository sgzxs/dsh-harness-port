(() => {
  'use strict'

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const $ = (selector, root = document) => root.querySelector(selector)
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector))
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value))

  /* ============================================================
     PPT-style deck controller
     One wheel gesture = one slide. Direction-aware page turn with
     per-slide staggered content reveals. Keyboard, dots, arrows,
     internal anchors and touch gestures use the same goTo().
     ============================================================ */
  const slides = $$('.slide')
  const total = slides.length
  const dots = $('#deckDots')
  const count = $('#deckCount')
  const prevButton = $('#deckPrev')
  const nextButton = $('#deckNext')
  const scrollBar = $('#scrollBar')
  const navLinks = new Map($$('.site-nav a').map((link) => [link.getAttribute('href').slice(1), link]))
  let current = 0
  let transitioning = false
  let transitionTimer = null
  let fitTimer = null

  slides.forEach((slide, index) => {
    slide.setAttribute('aria-hidden', 'true')
    slide.setAttribute('inert', '')
    slide.classList.add('is-after')
    const dot = document.createElement('button')
    dot.type = 'button'
    dot.dataset.goto = String(index)
    dot.setAttribute('aria-label', `第 ${index + 1} 页：${slide.dataset.title || ''}`)
    const tip = document.createElement('span')
    tip.className = 'dot-tip'
    tip.textContent = `${String(index + 1).padStart(2, '0')} · ${slide.dataset.title || ''}`
    dot.append(tip)
    dot.addEventListener('click', () => goTo(index))
    dots.append(dot)
  })
  const dotButtons = $$('button', dots)

  function animateCounters(slide) {
    for (const el of $$('[data-count]', slide)) {
      const target = Number(el.dataset.count)
      if (!Number.isFinite(target)) continue
      const token = (el._countToken || 0) + 1
      el._countToken = token
      if (reduceMotion) { el.textContent = String(target); continue }
      el.textContent = '0'
      const started = performance.now()
      const duration = 980
      function frame(now) {
        if (el._countToken !== token) return
        const progress = clamp((now - started) / duration, 0, 1)
        const eased = 1 - Math.pow(1 - progress, 3)
        el.textContent = String(Math.round(target * eased))
        if (progress < 1) requestAnimationFrame(frame)
        else el.textContent = String(target)
      }
      requestAnimationFrame(frame)
    }
  }

  // PowerPoint-like "shrink to fit": on desktop, if a composed page is taller
  // than the usable viewport, uniformly scale the whole page content slightly.
  // Mobile (<900px) keeps natural text size and scrolls the active slide.
  function fitActiveSlide() {
    const slide = slides[current]
    const inner = slide.querySelector('.slide-inner') || slide.querySelector('.hero-inner')
    if (!inner) return
    inner.style.transform = ''
    inner.style.transformOrigin = '50% 50%'
    if (window.innerWidth <= 900) return
    const style = getComputedStyle(slide)
    const available = slide.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom)
    // offsetHeight is the natural layout size. getBoundingClientRect() would
    // include the slide's in-flight page-turn scale and make the fit slightly
    // too generous during the entrance transition.
    const needed = inner.offsetHeight
    if (needed > available + 2) {
      const scale = Math.max(.58, available / needed)
      inner.style.transform = `scale(${scale})`
    }
  }

  function goTo(requested, options = {}) {
    const target = clamp(requested, 0, total - 1)
    if (!options.initial && target === current) return false
    if (!options.initial && transitioning) return false
    clearTimeout(transitionTimer)
    const previous = slides[current]
    current = target
    const active = slides[current]
    const isInitial = Boolean(options.initial)

    slides.forEach((slide, index) => {
      const on = index === current
      const wasOn = slide.classList.contains('is-active')
      slide.classList.toggle('is-active', on)
      slide.classList.toggle('is-before', index < current)
      slide.classList.toggle('is-after', index > current)
      slide.setAttribute('aria-hidden', String(!on))
      slide.toggleAttribute('inert', !on)
      if (on) {
        slide.scrollTop = 0
        const items = $$('.reveal', slide)
        items.forEach((el) => el.classList.remove('in'))
        requestAnimationFrame(() => requestAnimationFrame(() => {
          if (current !== index) return
          setTimeout(() => {
            if (current === index) items.forEach((el) => el.classList.add('in'))
          }, isInitial ? 60 : 95)
        }))
        animateCounters(slide)
        fitActiveSlide()
      } else if (wasOn && slide !== previous) {
        $$('.reveal', slide).forEach((el) => el.classList.remove('in'))
      } else if (wasOn) {
        setTimeout(() => {
          if (slides[current] !== slide) $$('.reveal', slide).forEach((el) => el.classList.remove('in'))
        }, reduceMotion ? 30 : 900)
      }
    })

    count.textContent = `${String(current + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`
    prevButton.disabled = current === 0
    nextButton.disabled = current === total - 1
    dotButtons.forEach((dot, index) => {
      if (index === current) dot.setAttribute('aria-current', 'true')
      else dot.removeAttribute('aria-current')
    })
    scrollBar.style.transform = `scaleX(${total > 1 ? current / (total - 1) : 1})`

    const navKey = active.dataset.nav || ''
    for (const [id, link] of navLinks) {
      if (id === navKey) link.setAttribute('aria-current', 'true')
      else link.removeAttribute('aria-current')
    }

    if (options.updateHash !== false) {
      try {
        const nextHash = current === 0 ? location.pathname + location.search : `#${active.id}`
        history.replaceState(null, '', nextHash)
      } catch { /* file:// browsing may restrict history updates */ }
    }

    if (active.id === 'top') startParticles()
    if (active.id === 'proof') restartShots()

    transitioning = !isInitial
    transitionTimer = setTimeout(() => {
      transitioning = false
      fitActiveSlide()
    }, reduceMotion ? 40 : 840)
    return true
  }

  function nextSlide() { return goTo(current + 1) }
  function previousSlide() { return goTo(current - 1) }

  prevButton.addEventListener('click', previousSlide)
  nextButton.addEventListener('click', nextSlide)

  // Any same-page anchor inside the deck (header nav, hero CTAs, skip link,
  // feature link) selects a slide rather than native document scrolling.
  document.addEventListener('click', (event) => {
    const anchor = event.target.closest?.('a[href^="#"]')
    if (!anchor) return
    const id = decodeURIComponent(anchor.getAttribute('href').slice(1))
    if (!id) return
    if (anchor.classList.contains('skip-link')) {
      event.preventDefault()
      $('#main').focus({ preventScroll: true })
      return
    }
    const index = slides.findIndex((slide) => slide.id === id)
    if (index < 0) return
    event.preventDefault()
    goTo(index)
  })

  // ---------- wheel: one gesture, one page ----------
  let wheelAccum = 0
  let wheelConsumed = false
  let wheelIdleTimer = 0
  window.addEventListener('wheel', (event) => {
    if (event.ctrlKey) return
    if (Math.abs(event.deltaY) < Math.abs(event.deltaX)) return
    const slide = slides[current]
    // On narrow/mobile layouts an active slide can be taller than the
    // viewport. Let its text scroll first; a boundary swipe turns the page.
    if (window.innerWidth <= 900 && slide.scrollHeight > slide.clientHeight + 2) {
      const atTop = slide.scrollTop <= 0
      const atBottom = slide.scrollTop + slide.clientHeight >= slide.scrollHeight - 2
      if ((event.deltaY > 0 && !atBottom) || (event.deltaY < 0 && !atTop)) return
    }
    event.preventDefault()
    clearTimeout(wheelIdleTimer)
    wheelIdleTimer = setTimeout(() => { wheelConsumed = false; wheelAccum = 0 }, 270)
    if (transitioning) { wheelConsumed = true; return }
    if (wheelConsumed) return
    wheelAccum += event.deltaY
    if (Math.abs(wheelAccum) < 28) return
    const direction = wheelAccum > 0 ? 1 : -1
    wheelAccum = 0
    if (goTo(current + direction)) wheelConsumed = true
    else wheelConsumed = true
  }, { passive: false })

  // ---------- keyboard ----------
  window.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const target = event.target
    const interactive = target instanceof Element && target.closest('button, a, input, textarea, select, [contenteditable="true"]')
    const forward = ['ArrowDown', 'PageDown', 'ArrowRight'].includes(event.key) || (event.key === ' ' && !interactive)
    const backward = ['ArrowUp', 'PageUp', 'ArrowLeft'].includes(event.key)
    if (forward) { event.preventDefault(); if (!event.repeat) nextSlide() }
    else if (backward) { event.preventDefault(); if (!event.repeat) previousSlide() }
    else if (event.key === 'Home') { event.preventDefault(); goTo(0) }
    else if (event.key === 'End') { event.preventDefault(); goTo(total - 1) }
  })

  // ---------- touch swipes ----------
  let touchStart = null
  document.addEventListener('touchstart', (event) => {
    if (event.touches.length !== 1) { touchStart = null; return }
    const slide = slides[current]
    const touch = event.touches[0]
    touchStart = { x: touch.clientX, y: touch.clientY, scrollable: slide.scrollHeight > slide.clientHeight + 2, atTop: slide.scrollTop <= 0, atBottom: slide.scrollTop + slide.clientHeight >= slide.scrollHeight - 2 }
  }, { passive: true })
  document.addEventListener('touchend', (event) => {
    if (!touchStart || event.changedTouches.length !== 1) return
    const touch = event.changedTouches[0]
    const dx = touch.clientX - touchStart.x
    const dy = touch.clientY - touchStart.y
    const start = touchStart
    touchStart = null
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.15) { goTo(current + (dx < 0 ? 1 : -1)); return }
    if (Math.abs(dy) < 65 || Math.abs(dy) < Math.abs(dx) * 1.15) return
    if (!start.scrollable || (dy < 0 && start.atBottom) || (dy > 0 && start.atTop)) goTo(current + (dy < 0 ? 1 : -1))
  }, { passive: true })

  window.addEventListener('hashchange', () => {
    const id = location.hash.slice(1)
    const index = slides.findIndex((slide) => slide.id === id)
    if (index >= 0 && index !== current) goTo(index, { updateHash: false })
  })
  window.addEventListener('resize', () => {
    clearTimeout(fitTimer)
    fitTimer = setTimeout(() => {
      if (window.innerWidth <= 900) {
        $$('.slide-inner, .slide-cover .hero-inner').forEach((inner) => { inner.style.transform = '' })
      }
      fitActiveSlide()
    }, 110)
  })
  window.addEventListener('load', fitActiveSlide)

  /* ============================================================
     Cover atmosphere: particle network + rotating type
     ============================================================ */
  const hero = $('.slide-cover')
  const canvas = $('#particleCanvas')
  const ctx = canvas.getContext('2d')
  const heroPointer = { x: -9999, y: -9999 }
  let canvasW = 0, canvasH = 0, dots2 = [], particleFrame = 0
  const dotColors = ['70,232,255', '160,107,255', '255,99,189', '255,194,104']
  function makeParticleDots() {
    const particleCount = clamp(Math.floor(canvasW * canvasH / 31000), 22, 64)
    dots2 = Array.from({ length: particleCount }, (_, index) => ({
      x: Math.random() * canvasW, y: Math.random() * canvasH,
      vx: (Math.random() - .5) * .15, vy: (Math.random() - .5) * .15,
      r: Math.random() * 1.5 + .55, color: dotColors[index % dotColors.length], alpha: Math.random() * .32 + .2,
    }))
  }
  function resizeCanvas() {
    const rect = hero.getBoundingClientRect()
    canvasW = Math.max(1, rect.width); canvasH = Math.max(1, rect.height)
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(canvasW * dpr); canvas.height = Math.round(canvasH * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    makeParticleDots()
    if (reduceMotion) drawParticles()
  }
  function drawParticles() {
    ctx.clearRect(0, 0, canvasW, canvasH)
    for (let i = 0; i < dots2.length; i++) {
      const a = dots2[i]
      if (!reduceMotion) {
        a.x += a.vx; a.y += a.vy
        if (a.x < -10) a.x = canvasW + 10; if (a.x > canvasW + 10) a.x = -10
        if (a.y < -10) a.y = canvasH + 10; if (a.y > canvasH + 10) a.y = -10
        const pdx = a.x - heroPointer.x, pdy = a.y - heroPointer.y
        if (Math.abs(pdx) < 140 && Math.abs(pdy) < 140) { a.x += pdx * .0022; a.y += pdy * .0022 }
      }
      ctx.beginPath(); ctx.fillStyle = `rgba(${a.color},${a.alpha})`; ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2); ctx.fill()
      for (let j = i + 1; j < dots2.length; j++) {
        const b = dots2[j], dx = a.x - b.x, dy = a.y - b.y, dist = Math.hypot(dx, dy)
        if (dist < 128) {
          ctx.beginPath(); ctx.strokeStyle = `rgba(125,171,255,${(1 - dist / 128) * .105})`; ctx.lineWidth = 1
          ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke()
        }
      }
      const cursorDist = Math.hypot(a.x - heroPointer.x, a.y - heroPointer.y)
      if (cursorDist < 155 && cursorDist > 2) {
        ctx.beginPath(); ctx.strokeStyle = `rgba(70,232,255,${(1 - cursorDist / 155) * .27})`; ctx.lineWidth = 1
        ctx.moveTo(a.x, a.y); ctx.lineTo(heroPointer.x, heroPointer.y); ctx.stroke()
      }
    }
  }
  function particleLoop() {
    if (reduceMotion || document.hidden || current !== 0) { particleFrame = 0; return }
    drawParticles()
    particleFrame = requestAnimationFrame(particleLoop)
  }
  function startParticles() {
    if (!particleFrame && !reduceMotion && !document.hidden && current === 0) particleFrame = requestAnimationFrame(particleLoop)
  }
  if (ctx) {
    resizeCanvas()
    let resizeCanvasTimer = 0
    window.addEventListener('resize', () => { clearTimeout(resizeCanvasTimer); resizeCanvasTimer = setTimeout(resizeCanvas, 130) })
    hero.addEventListener('pointermove', (event) => {
      const rect = hero.getBoundingClientRect()
      heroPointer.x = event.clientX - rect.left; heroPointer.y = event.clientY - rect.top
      if (reduceMotion) drawParticles()
    })
    hero.addEventListener('pointerleave', () => { heroPointer.x = -9999; heroPointer.y = -9999; if (reduceMotion) drawParticles() })
    document.addEventListener('visibilitychange', () => { if (!document.hidden) startParticles() })
  }

  const rotator = $('#heroRotator')
  const phrases = ['结构化的移植分析', '可指定的工作区与 Session', '会呼吸的真实 Agent 任务', '可验收的移植闭环']
  if (!reduceMotion) {
    let phraseIndex = 0
    let characterIndex = phrases[0].length
    let deleting = true
    let pauseUntil = performance.now() + 1400
    function typeTick(now) {
      if (current === 0) {
        if (now < pauseUntil) { requestAnimationFrame(typeTick); return }
        const phrase = phrases[phraseIndex]
        if (deleting) {
          characterIndex -= 1
          rotator.textContent = phrase.slice(0, Math.max(0, characterIndex)) || '\u00a0'
          if (characterIndex <= 0) {
            deleting = false
            phraseIndex = (phraseIndex + 1) % phrases.length
            pauseUntil = now + 240
          }
        } else {
          const next = phrases[phraseIndex]
          characterIndex += 1
          rotator.textContent = next.slice(0, characterIndex)
          if (characterIndex >= next.length) { deleting = true; pauseUntil = now + 1750 }
        }
      }
      setTimeout(() => requestAnimationFrame(typeTick), deleting ? 36 : 68)
    }
    setTimeout(() => requestAnimationFrame(typeTick), 1800)
  }

  /* ============================================================
     Small ambient interactions on feature pages
     ============================================================ */
  const flowSteps = $$('.flow-step')
  let flowIndex = 0
  if (flowSteps.length && !reduceMotion) {
    setInterval(() => {
      if (slides[current].id !== 'pipeline') return
      flowIndex = (flowIndex + 1) % flowSteps.length
      flowSteps.forEach((step, index) => step.classList.toggle('active', index === flowIndex))
    }, 1700)
  }
  $$('.spotlight').forEach((card) => {
    card.addEventListener('pointermove', (event) => {
      const rect = card.getBoundingClientRect()
      card.style.setProperty('--mx', `${((event.clientX - rect.left) / rect.width) * 100}%`)
      card.style.setProperty('--my', `${((event.clientY - rect.top) / rect.height) * 100}%`)
    })
  })
  const targetModeLabel = $('#targetModeLabel')
  if (targetModeLabel && !reduceMotion) {
    const modes = ['新建 Session', '已有 Session']
    let modeIndex = 0
    setInterval(() => {
      if (slides[current].id !== 'feat-target') return
      targetModeLabel.classList.add('switching')
      setTimeout(() => {
        modeIndex = (modeIndex + 1) % modes.length
        targetModeLabel.textContent = modes[modeIndex]
        targetModeLabel.classList.remove('switching')
      }, 240)
    }, 3200)
  }

  const toolToggle = $('#toolToggle')
  const toolStatus = $('#toolStatus')
  if (toolToggle) {
    const paintTool = () => {
      const on = toolToggle.getAttribute('aria-checked') === 'true'
      toolStatus.textContent = on ? '已启用' : '已停用'
      toolStatus.style.color = on ? 'var(--mint)' : 'var(--faint)'
    }
    toolToggle.addEventListener('click', () => {
      toolToggle.setAttribute('aria-checked', String(toolToggle.getAttribute('aria-checked') !== 'true'))
      paintTool()
    })
    paintTool()
  }

  /* ============================================================
     Interactive execution state-machine (simulation)
     ============================================================ */
  const demoWindow = $('#demoWindow')
  const demoBadge = $('#demoBadge')
  const demoDesc = $('#demoDesc')
  const demoJson = $('#demoJson')
  const demoLog = $('#demoLog')
  const demoRun = $('#demoRun')
  const demoOwner = $('#demoOwner')
  const demoComplete = $('#demoComplete')
  const demoReset = $('#demoReset')
  const demoStartLabel = $('#demoStartLabel')
  const demoButtons = $$('[data-demo-action]', demoWindow)
  const stateNodes = $$('.state-node', demoWindow)
  const labelMap = { idle: '未启动', starting: '正在启动', running: '运行中', pausing: '正在暂停', paused: '已暂停', awaiting_review: '待验收 · 可继续', cancelling: '正在取消', cancelled: '已取消' }
  const descMap = {
    idle: '尚未分配负责 Agent。保存工作区与 Session 目标后，点击“开始移植”才会真正派出 Agent。',
    starting: 'Host 正在创建或确认 Session，并投递包含目标、范围与计划的启动提示……',
    running: '负责 Agent 正在执行当前 turn。你可以暂停或取消；也可以模拟它自然完成，让它进入待验收。',
    pausing: '暂停请求已发往 sessionController。等待 Agent 结束当前 turn 并回到空闲，再进入已暂停。',
    paused: 'Agent 已空闲，Session 仍然保留。点击“恢复 / 继续”会向同一 Session 发送续作提示。',
    awaiting_review: 'Agent 已完成当前 turn，但任务不会被自动标成 done。等待你验收，或让它继续。',
    cancelling: '取消请求已发出，正在终止当前任务……',
    cancelled: '任务已取消，计划被标记为受阻。Session 历史仍保留，你可以重新开始。',
  }
  const allowed = {
    idle: ['start'], starting: [], running: ['pause', 'cancel', 'complete'], pausing: [], paused: ['resume', 'cancel'],
    awaiting_review: ['resume', 'cancel'], cancelling: [], cancelled: ['start'], failed: ['start'],
  }
  const nodeMap = { idle: 'idle', starting: 'running', running: 'running', pausing: 'paused', paused: 'paused', awaiting_review: 'awaiting_review', cancelling: 'cancelled', cancelled: 'cancelled' }
  let demo = { state: 'running', runCount: 1, session: 'session-demo-01', timer: null, clock: 0 }
  function demoLogLine(text, tone = '') {
    const item = document.createElement('div')
    item.className = `demo-log-line ${tone}`.trim()
    const clock = String(Math.floor(demo.clock / 60)).padStart(2, '0') + ':' + String(demo.clock % 60).padStart(2, '0')
    demo.clock += 1
    const stamp = document.createElement('span'); stamp.className = 't'; stamp.textContent = `[${clock}]`
    const body = document.createElement('span'); body.textContent = text
    item.append(stamp, body); demoLog.appendChild(item); demoLog.scrollTop = demoLog.scrollHeight
    while (demoLog.children.length > 8) demoLog.firstElementChild.remove()
  }
  function scheduleDemo(ms, work) {
    clearTimeout(demo.timer)
    demo.timer = setTimeout(() => { demo.timer = null; work() }, reduceMotion ? Math.min(ms, 80) : ms)
  }
  function renderDemo() {
    const state = demo.state
    demoWindow.dataset.state = state
    demoBadge.textContent = labelMap[state]
    demoDesc.textContent = descMap[state]
    demoRun.textContent = state === 'idle' ? 'NOT ASSIGNED' : `RUN #${demo.runCount} · SAME SESSION`
    demoOwner.textContent = state === 'idle' ? '尚未分配负责 Agent' : `Session Agent · ${demo.session}`
    demoStartLabel.textContent = state === 'cancelled' || state === 'failed' ? '重新开始' : '开始移植'
    for (const button of demoButtons) button.disabled = !allowed[state].includes(button.dataset.demoAction)
    demoComplete.disabled = state !== 'running'
    demoReset.disabled = state === 'idle'
    stateNodes.forEach((node) => node.classList.toggle('active', node.dataset.node === nodeMap[state]))
    const obj = { state, sessionId: state === 'idle' ? null : demo.session, runCount: demo.runCount, lastKnownAgentStatus: state === 'running' ? 'running' : ['paused', 'awaiting_review', 'cancelled', 'idle'].includes(state) ? 'idle' : 'running' }
    demoJson.innerHTML = JSON.stringify(obj, null, 2)
      .replace(/"([^"]+)":/g, '<span class="j-key">"$1"</span>:')
      .replace(/: "([^"]*)"/g, ': <span class="j-str">"$1"</span>')
      .replace(/: (\d+)/g, ': <span class="j-num">$1</span>')
      .replace(/: null/g, ': <span class="j-muted">null</span>')
  }
  function goDemo(state) { demo.state = state; renderDemo() }
  function demoAction(action) {
    if (demo.timer || !allowed[demo.state].includes(action)) return
    if (action === 'start') {
      demo.clock = 0; demoLog.replaceChildren()
      if (demo.state === 'cancelled' || demo.state === 'idle') {
        demo.runCount = 1
        demo.session = 'session-demo-' + String(Math.floor(Math.random() * 90 + 10))
        demo.clock = 0
      }
      goDemo('starting'); demoLogLine('POST /harness-port/projects/control  →  start', 'sys')
      scheduleDemo(700, () => {
        goDemo('running'); demo.runCount = Math.max(1, demo.runCount); demoLogLine(`Agent 已接管 · ${demo.session} · 移植 · LifecycleProbe`, 'ok')
        demoLogLine('execution.state = "running"  ·  Agent 正在执行当前 turn', 'sys')
      })
    } else if (action === 'pause') {
      goDemo('pausing'); demoLogLine('POST /projects/control → pause', 'sys'); demoLogLine('sessionController.cancel({ sessionId }) 已接受', 'warn')
      scheduleDemo(650, () => { goDemo('paused'); demoLogLine('agent/status → idle · 已暂停，同一 Session 等待恢复', 'ok') })
    } else if (action === 'resume') {
      goDemo('starting'); demoLogLine('POST /projects/control → resume', 'sys'); demoLogLine('向同一 Session 发送续作提示…', 'sys')
      scheduleDemo(720, () => { demo.runCount += 1; goDemo('running'); demoLogLine(`RUN #${demo.runCount} · 同一 Session 继续，不重做已完成步骤`, 'ok') })
    } else if (action === 'complete') {
      demoLogLine('Agent 完成当前 turn · 写回计划 note', 'sys')
      scheduleDemo(560, () => { goDemo('awaiting_review'); demoLogLine('agent/status → idle · 自动进入 awaiting_review', 'ok'); demoLogLine('未自动标为 done · 等待验收或继续', 'warn') })
    } else if (action === 'cancel') {
      goDemo('cancelling'); demoLogLine('POST /projects/control → cancel', 'sys'); demoLogLine('正在取消当前任务…', 'err')
      scheduleDemo(620, () => { goDemo('cancelled'); demoLogLine('execution.state = "cancelled" · 计划标记为受阻', 'err') })
    }
  }
  demoButtons.forEach((button) => button.addEventListener('click', () => demoAction(button.dataset.demoAction)))
  demoComplete.addEventListener('click', () => demoAction('complete'))
  demoReset.addEventListener('click', () => {
    if (demo.timer) { clearTimeout(demo.timer); demo.timer = null }
    demo = { state: 'idle', runCount: 0, session: null, timer: null, clock: 0 }
    demoLog.replaceChildren()
    goDemo('idle'); demoLogLine('等待开始 · 这是一个模拟演示，不会创建真实 Session', '')
  })
  demo.clock = 0
  demoLogLine('计划 LifecycleProbe 已保存 · 目标 .dsh → 新建 Session', '')
  demoLogLine('Agent 已接管 · session-demo-01 · 移植 · LifecycleProbe', 'sys')
  demoLogLine('execution.state = "running" · 等待你的下一步操作', 'ok')
  renderDemo()

  /* ============================================================
     Real screenshot carousel (proof slide only)
     ============================================================ */
  const shots = $$('.shot')
  const shotTabs = $$('.shot-tab')
  const shotKicker = $('#shotKicker')
  const shotTitle = $('#shotTitle')
  const shotDesc = $('#shotDesc')
  const gallery = $('#gallery')
  const shotSlides = [
    { kicker: 'STATE 01 · RUNNING', title: '负责 Agent 真的在跑', desc: 'DSH 新建 Session 后侧栏出现真实会话；工作台显示负责 Agent、所属工作区，以及暂停/取消按钮。截图已只保留插件内容区域。' },
    { kicker: 'STATE 02 · PAUSED', title: '同一个 Session，随叫随续', desc: '暂停中止当前 turn，但保留绑定。点击恢复后，仍由同一个 Session 继续负责这条移植任务。' },
    { kicker: 'STATE 03 · AWAITING REVIEW', title: '不是假进度，是 Agent 真的写回来了', desc: '只读自检结束后，Agent 实际调用 port_project_update 写入 note=smoke-ok；工作台自动进入待验收 / 可继续。' },
    { kicker: 'PRODUCT · WORKBENCH', title: '原生工作台，把目标与状态放在一起', desc: '工作区与 Session 目标、负责 Agent、暂停/恢复/取消按钮和计划进度都在同一张任务卡里；界面沿用 DSH 原生控件、图标与主题变量。' },
    { kicker: 'PRODUCT · PLUGIN MANAGER', title: '从列表到详情，都有名字和图标', desc: '中英双语展示元数据与原创图标，在 DSH Plugin Manager 中实际渲染；详情页可读到 README、验证方式与边界。' },
  ]
  let shotIndex = 0, shotTimer = null, galleryPaused = false
  function showShot(next, reschedule = true) {
    shotIndex = (next + shotSlides.length) % shotSlides.length
    shots.forEach((image, index) => {
      const activeShot = index === shotIndex
      image.classList.toggle('active', activeShot)
      if (activeShot) image.removeAttribute('aria-hidden'); else image.setAttribute('aria-hidden', 'true')
    })
    shotTabs.forEach((tab, index) => tab.setAttribute('aria-pressed', String(index === shotIndex)))
    shotKicker.textContent = shotSlides[shotIndex].kicker
    shotTitle.textContent = shotSlides[shotIndex].title
    shotDesc.textContent = shotSlides[shotIndex].desc
    if (reschedule) restartShots()
  }
  function restartShots() {
    if (shotTimer) clearTimeout(shotTimer)
    if (reduceMotion) return
    function tick() {
      if (slides[current].id === 'proof' && !galleryPaused && !document.hidden) showShot(shotIndex + 1, false)
      shotTimer = setTimeout(tick, 4600)
    }
    shotTimer = setTimeout(tick, 4600)
  }
  shotTabs.forEach((tab) => tab.addEventListener('click', () => showShot(Number(tab.dataset.shot))))
  $('#shotPrev').addEventListener('click', () => showShot(shotIndex - 1))
  $('#shotNext').addEventListener('click', () => showShot(shotIndex + 1))
  gallery.addEventListener('pointerenter', () => { galleryPaused = true })
  gallery.addEventListener('pointerleave', () => { galleryPaused = false })
  gallery.addEventListener('focusin', () => { galleryPaused = true })
  gallery.addEventListener('focusout', () => { galleryPaused = false })

  /* ============================================================
     Copy install command + toast
     ============================================================ */
  const toast = $('#toast')
  let toastTimer = 0
  function showToast(message) {
    toast.textContent = message; toast.classList.add('show')
    clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove('show'), 2400)
  }
  async function copyText(text) {
    if (navigator.clipboard?.writeText) {
      try { await navigator.clipboard.writeText(text); return true } catch { /* restricted context */ }
    }
    const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'
    document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove()
    if (!ok) throw new Error('copy command was not accepted')
    return true
  }
  const copyButton = $('#copyInstall')
  const copyLabel = $('#copyLabel')
  copyButton.addEventListener('click', async () => {
    try {
      await copyText($('#installCmd').textContent)
      copyLabel.textContent = '已复制 ✓'; showToast('安装命令已复制到剪贴板')
      setTimeout(() => { copyLabel.textContent = '复制' }, 2000)
    } catch {
      const range = document.createRange(); range.selectNodeContents($('#installCmd'))
      const selection = window.getSelection(); selection.removeAllRanges(); selection.addRange(range)
      showToast('浏览器限制了自动复制，已选中命令 — 请按 Ctrl+C')
    }
  })

  /* ---------- boot: restore deep link or cover ---------- */
  const hashId = location.hash.slice(1)
  const startIndex = Math.max(0, slides.findIndex((slide) => slide.id === hashId))
  goTo(startIndex, { initial: true, updateHash: false })
})()
