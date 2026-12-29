(() => {
  const get = id => document.getElementById(id)
  const shell = document.querySelector('.oneShell')
  const thread = get('oneThread')
  const history = get('oneHistory')
  const messages = get('oneMessages')
  const form = get('oneComposer')
  const question = get('oneQuestion')
  const image = get('oneImage')
  const remove = get('oneRemove')
  const send = get('oneSend')
  const status = get('oneStatus')
  const toggle = get('oneSidebarToggle')
  const storageKey = 'tws-ask-one-chats-v1'
  const chats = readChats()
  const allowedImages = ['image/png', 'image/jpeg', 'image/webp']
  let current = makeChat()
  let endpoint
  try {
    const url = new URL(settings.askOneEndpoint)
    if (url.protocol === 'https:' && !url.username && !url.password) endpoint = url.href
  } catch {}

  function makeChat() {
    return { id: crypto.randomUUID(), title: '', messages: [], pending: false, error: '' }
  }

  function readChats() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || '[]')
      if (!Array.isArray(saved)) return []
      return saved.filter(chat => typeof chat?.id === 'string' &&
        typeof chat.title === 'string' && Array.isArray(chat.messages) &&
        chat.messages.every(message => typeof message?.user === 'boolean' &&
          Array.isArray(message.lines) && message.lines.every(line => typeof line === 'string')))
        .slice(0, 30)
    } catch {
      return []
    }
  }

  function saveChat(chat) {
    try {
      const previous = readChats().filter(item => item.id !== chat.id)
      const entry = { id: chat.id, title: chat.title, messages: chat.messages.slice(-40) }
      localStorage.setItem(storageKey, JSON.stringify([entry, ...previous].slice(0, 30)))
    } catch {
      // Keep the current chat usable when browser storage is unavailable.
    }
  }

  function buildQuestion(text, previousQuestion) {
    const guidance = 'Separate provided facts from interpretation. Ask for missing symbol, timeframe, date or evidence. Do not invent live data.'
    const extra = '\n\nAnalysis guidance: ' + guidance
    if (text.length + extra.length > 1200) return text
    const prefix = '\n\nEarlier user question for context, if relevant: '
    const remaining = 1200 - text.length - extra.length - prefix.length
    const context = previousQuestion && remaining > 40 ? prefix + previousQuestion.slice(0, remaining) : ''
    return text + context + extra
  }

  function setSidebar(open) {
    shell.classList.toggle('oneOpen', open)
    toggle.setAttribute('aria-expanded', String(open))
    toggle.setAttribute('aria-label', open ? 'Hide chats' : 'Show chats')
  }

  function clearAttachment() {
    image.value = ''
    remove.hidden = true
    remove.textContent = ''
  }

  function selectChat(chat) {
    current = chat
    question.value = ''
    clearAttachment()
    setSidebar(false)
    draw()
  }

  function renderHistory() {
    history.replaceChildren()
    if (!chats.length) {
      const empty = document.createElement('p')
      empty.textContent = 'No chats yet'
      history.append(empty)
    }
    for (const chat of chats) {
      const button = document.createElement('button')
      button.type = 'button'
      button.textContent = chat.title
      if (chat === current) button.setAttribute('aria-current', 'true')
      button.addEventListener('click', () => {
        selectChat(chat)
        question.focus()
      })
      history.append(button)
    }
  }

  function renderMessage(message) {
    const article = document.createElement('article')
    article.className = message.user ? 'oneMessage oneUser' : 'oneMessage'
    const author = document.createElement('strong')
    author.textContent = message.user ? 'You' : 'Ask ONE'
    article.append(author)
    if (!message.user) article.append(get('oneDisclaimer').content.cloneNode(true))
    for (const text of message.lines) {
      const paragraph = document.createElement('p')
      paragraph.textContent = text
      article.append(paragraph)
    }
    messages.append(article)
  }

  function draw() {
    renderHistory()
    messages.replaceChildren()
    get('oneEmpty').hidden = current.messages.length > 0
    current.messages.forEach(renderMessage)
    status.textContent = !endpoint ? 'Ask ONE is waiting for its backend connection.'
      : current.pending ? 'Preparing your reply…' : current.error
    send.disabled = !endpoint || current.pending
    thread.scrollTop = thread.scrollHeight
  }

  toggle.addEventListener('click', () => setSidebar(!shell.classList.contains('oneOpen')))
  shell.addEventListener('keydown', event => {
    if (event.key === 'Escape' && shell.classList.contains('oneOpen')) {
      setSidebar(false)
      toggle.focus()
    }
  })
  get('oneNew').addEventListener('click', () => {
    selectChat(makeChat())
    question.focus()
  })
  shell.querySelectorAll('[data-question]').forEach(button => {
    button.addEventListener('click', () => {
      question.value = button.dataset.question
      setSidebar(false)
      question.focus()
    })
  })
  image.addEventListener('change', () => {
    const file = image.files[0]
    if (!file) {
      clearAttachment()
      return
    }
    remove.textContent = 'Remove ' + file.name + ' ×'
    remove.hidden = false
    if (!question.value.trim()) question.value = 'Review the attached chart and explain its visible market structure.'
  })
  remove.addEventListener('click', () => {
    clearAttachment()
    image.focus()
  })

  function encodeImage(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result)
      reader.onerror = () => reject(new Error('Could not read the chart attachment.'))
      reader.readAsDataURL(file)
    })
  }

  form.addEventListener('submit', async event => {
    event.preventDefault()
    const text = question.value.trim()
    const file = image.files[0]
    const chat = current
    const previousQuestion = chat.messages.findLast(message => message.user)?.lines[0]
    if (!endpoint || !text || chat.pending) return
    if (file && (!allowedImages.includes(file.type) || file.size > 2 * 1024 * 1024)) {
      status.textContent = 'Choose a PNG, JPEG or WebP up to 2 MB.'
      return
    }
    if (!chat.title) {
      chat.title = text.length <= 45 ? text : text.slice(0, 45) + '…'
      chats.unshift(chat)
    }
    chat.messages.push({ user: true, lines: file ? [text, 'Attached chart: ' + file.name] : [text] })
    saveChat(chat)
    chat.error = ''
    chat.pending = true
    question.value = ''
    clearAttachment()
    draw()
    try {
      const attachment = file ? await encodeImage(file) : undefined
      const response = await fetch(endpoint, {
        method: 'POST',
        credentials: 'omit',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: buildQuestion(text, previousQuestion), image: attachment }),
        signal: AbortSignal.timeout(110_000)
      })
      if (response.status === 429 || response.status === 503) throw new Error('Ask ONE is busy. Please try again shortly.')
      if (!response.ok) throw new Error('Ask ONE could not get a reply. Please try again.')
      const payload = await response.json()
      const lines = (Array.isArray(payload.parts) ? payload.parts : [])
        .map(part => part?.text)
        .filter(text => typeof text === 'string' && text.trim())
      if (!lines.length) throw new Error('Ask ONE did not return a complete reply.')
      chat.messages.push({ user: false, lines })
      saveChat(chat)
    } catch (error) {
      chat.error = error.name === 'Error' ? error.message : 'Ask ONE is temporarily unavailable. Please try again.'
    } finally {
      chat.pending = false
      if (chat === current) draw()
    }
  })
  draw()
})()
