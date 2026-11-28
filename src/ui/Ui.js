import config from '../config.js'
import Experience from '../Experience/Experience.js'
import Interaction from '../Experience/Interaction.js'
import MusicAnalyser from '../Experience/MusicAnalyser.js'
import MusicVisual from '../Experience/MusicVisual.js'

const esc = (_value = '') => String(_value).replace(/[&<>"']/g, (_c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' }[_c]))
const button = (_url, _label, _class = 'btn') => _url ? `<a class="${_class}" href="${esc(_url)}" target="_blank" rel="noopener noreferrer">${esc(_label)}</a>` : ''
const chips = (_list) => (_list || []).map((_item) => `<span class="chip">${esc(_item)}</span>`).join('')

export default class Ui
{
    constructor()
    {
        this.experience = new Experience()
        this.root = document.querySelector('#ui')
        this.loader = document.querySelector('#loader')
        this.entered = false

        this.setNav()
        this.setDock()
        this.setPanel()
        this.setTooltip()
        this.setWelcome()
        this.setLoading()
        this.setInteraction()

        window.addEventListener('keydown', (_event) =>
        {
            if(_event.key === 'Escape')
                this.close()
        })
    }

    /**
     * Loading screen -> welcome screen
     */
    setLoading()
    {
        const bar = this.loader.querySelector('.loader-bar span')
        const percent = this.loader.querySelector('.loader-pct')
        const resources = this.experience.resources
        let done = false

        const finish = () =>
        {
            if(done)
                return
            done = true
            bar.style.width = '100%'
            percent.textContent = '100%'
            setTimeout(() =>
            {
                this.loader.classList.add('hidden')
                this.welcome.classList.remove('hidden')
                this.welcome.querySelector('button').focus()
            }, 400)
        }

        resources.on('progress', (_group) =>
        {
            const ratio = Math.min(_group.loaded / _group.toLoad, 1)
            bar.style.width = `${Math.round(ratio * 100)}%`
            percent.textContent = `${Math.round(ratio * 100)}%`
        })
        resources.on('end', finish)
        setTimeout(finish, 20000) // safety net
    }

    setWelcome()
    {
        this.welcome = document.createElement('div')
        this.welcome.className = 'welcome hidden'
        this.welcome.innerHTML = `
            <div class="welcome-card">
                <p class="eyebrow">Portfolio</p>
                <h1>Welcome to ${esc(config.name)}'s<br>Developer Studio</h1>
                <p class="muted">${esc(config.tagline)}</p>
                <button class="btn primary big" type="button">Enter Studio</button>
                <p class="hint">Drag to look around &middot; Scroll to zoom<br>Click the monitor, laptop or TV</p>
            </div>`
        this.root.appendChild(this.welcome)

        this.welcome.querySelector('button').addEventListener('click', () =>
        {
            this.entered = true
            if(config.musicStartsOnEnter && this.togglePlay && this.audio.paused)
                this.togglePlay() // started by the visitor's click, so the browser allows sound
            this.welcome.classList.add('hidden')
            this.nav.classList.remove('hidden')
            this.dock.classList.remove('hidden')
            this.interaction.enabled = true
        })
    }

    /**
     * Top navigation
     */
    setNav()
    {
        this.nav = document.createElement('nav')
        this.nav.className = 'nav hidden'
        this.nav.setAttribute('aria-label', 'Portfolio sections')
        this.nav.innerHTML = ['projects', 'skills', 'achievements', 'about', 'contact']
            .map((_key) => `<button type="button" data-view="${_key}">${this.views[_key].nav}</button>`)
            .join('')
        this.root.appendChild(this.nav)

        this.nav.addEventListener('click', (_event) =>
        {
            const target = _event.target.closest('[data-view]')
            if(target)
                this.open(target.dataset.view)
        })
    }

    /**
     * Bottom-left dock: time of day + music player
     */
    setDock()
    {
        this.dock = document.createElement('div')
        this.dock.className = 'dock hidden'
        this.dock.innerHTML = `
            <div class="player hidden">
                <button class="icon play" type="button" aria-label="Play">&#9654;</button>
                <div class="track">
                    <span class="track-title"></span>
                    <input class="seek" type="range" min="0" max="100" step="0.1" value="0" aria-label="Progress">
                    <span class="time">0:00</span>
                </div>
                <button class="icon next" type="button" aria-label="Next track">&#9197;</button>
                <button class="icon mute" type="button" aria-label="Mute">&#9835;</button>
                <input class="vol" type="range" min="0" max="1" step="0.01" value="0.6" aria-label="Volume">
            </div>
            <div class="times themes" role="group" aria-label="Theme">
                <button type="button" data-theme="sunny" class="active">Sunny</button>
                <button type="button" data-theme="midnight">Midnight</button>
            </div>
            <div class="times" role="group" aria-label="Time of day">
                ${['morning', 'afternoon', 'sunset', 'night'].map((_t) => `<button type="button" data-time="${_t}" class="${_t === 'night' ? 'active' : ''}">${_t[0].toUpperCase() + _t.slice(1)}</button>`).join('')}
            </div>`
        this.root.appendChild(this.dock)

        this.timeOfDay = 'night'
        this.dock.addEventListener('click', (_event) =>
        {
            const time = _event.target.closest('[data-time]')
            if(time)
                this.setTimeOfDay(time.dataset.time)

            const theme = _event.target.closest('[data-theme]')
            if(theme)
                this.setTheme(theme.dataset.theme)
        })

        this.setPlayer()
    }

    setTimeOfDay(_name)
    {
        this.timeOfDay = _name
        this.dock.querySelectorAll('[data-time]').forEach((_b) => _b.classList.toggle('active', _b.dataset.time === _name))
        const baked = this.experience.world && this.experience.world.baked
        if(baked)
            baked.setTimeOfDay(_name)
    }

    setTheme(_name)
    {
        this.dock.querySelectorAll('[data-theme]').forEach((_b) => _b.classList.toggle('active', _b.dataset.theme === _name))
        const baked = this.experience.world && this.experience.world.baked
        if(baked)
            baked.setTheme(_name)
    }

    cycleTimeOfDay()
    {
        const order = ['morning', 'afternoon', 'sunset', 'night']
        this.setTimeOfDay(order[(order.indexOf(this.timeOfDay) + 1) % order.length])
    }

    /**
     * Music player (never autoplays)
     */
    setPlayer()
    {
        this.tracks = config.music || []
        this.player = this.dock.querySelector('.player')
        if(!this.tracks.length)
            return

        this.player.classList.remove('hidden')
        this.trackIndex = 0
        this.audio = new Audio()
        this.audio.preload = 'none'
        this.audio.volume = 0.6
        this.audio.loop = this.tracks.length === 1 // one song: repeat it forever

        // Lights up the speakers and the monitor in time with the music
        this.analyser = new MusicAnalyser(this.audio)
        this.visual = new MusicVisual(this.audio, () => this.tracks[this.trackIndex].title)

        const play = this.player.querySelector('.play')
        const next = this.player.querySelector('.next')
        const mute = this.player.querySelector('.mute')
        const seek = this.player.querySelector('.seek')
        const volume = this.player.querySelector('.vol')
        const title = this.player.querySelector('.track-title')
        const time = this.player.querySelector('.time')
        const format = (_s) => `${Math.floor(_s / 60)}:${String(Math.floor(_s % 60)).padStart(2, '0')}`

        if(this.tracks.length < 2)
            next.classList.add('hidden')

        const load = () =>
        {
            this.audio.src = this.tracks[this.trackIndex].src
            title.textContent = this.tracks[this.trackIndex].title
        }
        title.textContent = this.tracks[0].title
        this.audio.src = this.tracks[0].src

        this.togglePlay = () =>
        {
            if(this.audio.paused)
                this.audio.play().catch(() => { title.textContent = 'Could not play this track' })
            else
                this.audio.pause()
        }

        play.addEventListener('click', this.togglePlay)
        next.addEventListener('click', () =>
        {
            this.trackIndex = (this.trackIndex + 1) % this.tracks.length
            load()
            this.audio.play().catch(() => {})
        })
        mute.addEventListener('click', () =>
        {
            this.audio.muted = !this.audio.muted
            mute.classList.toggle('off', this.audio.muted)
        })
        volume.addEventListener('input', () =>
        {
            this.audio.volume = Number(volume.value)
            this.audio.muted = false
            mute.classList.remove('off')
        })
        seek.addEventListener('input', () =>
        {
            if(this.audio.duration)
                this.audio.currentTime = (Number(seek.value) / 100) * this.audio.duration
        })

        this.audio.addEventListener('play', () => { play.innerHTML = '&#10074;&#10074;'; play.setAttribute('aria-label', 'Pause') })
        this.audio.addEventListener('pause', () => { play.innerHTML = '&#9654;'; play.setAttribute('aria-label', 'Play') })
        this.audio.addEventListener('timeupdate', () =>
        {
            if(this.audio.duration)
            {
                seek.value = (this.audio.currentTime / this.audio.duration) * 100
                time.textContent = `${format(this.audio.currentTime)} / ${format(this.audio.duration)}`
            }
        })
        this.audio.addEventListener('ended', () =>
        {
            this.trackIndex = (this.trackIndex + 1) % this.tracks.length
            load()
            this.audio.play().catch(() => {})
        })
    }

    /**
     * Modal panel
     */
    setPanel()
    {
        this.overlay = document.createElement('div')
        this.overlay.className = 'overlay hidden'
        this.overlay.innerHTML = `
            <section class="panel" role="dialog" aria-modal="true" aria-labelledby="panel-title">
                <header>
                    <h2 id="panel-title"></h2>
                    <button class="close" type="button" aria-label="Close">&times;</button>
                </header>
                <div class="panel-body"></div>
            </section>`
        this.root.appendChild(this.overlay)

        this.panel = this.overlay.querySelector('.panel')
        this.title = this.overlay.querySelector('h2')
        this.body = this.overlay.querySelector('.panel-body')

        this.overlay.addEventListener('click', (_event) =>
        {
            if(_event.target === this.overlay || _event.target.closest('.close'))
                this.close()
        })

        // Keep scrolling / dragging inside the panel from moving the 3D camera
        for(const _name of ['wheel', 'mousewheel', 'touchstart', 'touchmove', 'mousedown', 'pointerdown'])
            this.overlay.addEventListener(_name, (_event) => _event.stopPropagation(), { passive: true })
    }

    open(_key)
    {
        const view = this.views[_key]
        this.title.textContent = view.title
        this.body.innerHTML = view.render()
        this.body.scrollTop = 0
        this.overlay.classList.remove('hidden')
        this.interaction.enabled = false
        this.tooltip.classList.add('hidden')
        this.nav.querySelectorAll('button').forEach((_b) => _b.classList.toggle('active', _b.dataset.view === _key))
        if(view.mount)
            view.mount(this.body)
        this.overlay.querySelector('.close').focus()
    }

    close()
    {
        if(this.overlay.classList.contains('hidden'))
            return
        this.overlay.classList.add('hidden')
        this.nav.querySelectorAll('button').forEach((_b) => _b.classList.remove('active'))
        if(this.entered)
            this.interaction.enabled = true
    }

    /**
     * Hover label + click on 3D objects
     */
    setTooltip()
    {
        this.tooltip = document.createElement('div')
        this.tooltip.className = 'tooltip hidden'
        this.root.appendChild(this.tooltip)
    }

    setInteraction()
    {
        const world = () => this.experience.world

        this.interaction = new Interaction(
            [
                { key: 'projects', label: 'Monitor: My Projects', getMesh: () => world().pcScreen && world().pcScreen.model.mesh },
                { key: 'about', label: 'Laptop: About Me', getMesh: () => world().macScreen && world().macScreen.model.mesh },
                { key: 'window', label: 'Window: Change time of day', getMesh: () => world().hotspots && world().hotspots.meshes.window },
                { key: 'shelf', label: 'Shelf: Achievements', getMesh: () => world().hotspots && world().hotspots.meshes.shelf },
                { key: 'speaker', label: 'Speaker: Play / pause music', getMesh: () => this.togglePlay && world().hotspots && world().hotspots.meshes.speaker },
                { key: 'speakerL', label: 'Speaker: Play / pause music', getMesh: () => this.togglePlay && world().speakers && world().speakers.meshes[0] },
                { key: 'speakerR', label: 'Speaker: Play / pause music', getMesh: () => this.togglePlay && world().speakers && world().speakers.meshes[1] },
                { key: 'tv', label: 'TV: Open my portfolio website', getMesh: () => world().tvVideo && world().tvVideo.model.mesh }
            ],
            {
                onHover: (_target, _event) =>
                {
                    if(!_target)
                    {
                        this.tooltip.classList.add('hidden')
                        document.body.style.cursor = ''
                        return
                    }
                    this.tooltip.textContent = _target.label
                    this.tooltip.style.left = `${_event.clientX + 16}px`
                    this.tooltip.style.top = `${_event.clientY + 16}px`
                    this.tooltip.classList.remove('hidden')
                    document.body.style.cursor = 'pointer'
                },
                onSelect: (_target) =>
                {
                    if(_target.key === 'tv')
                        window.open(config.portfolioUrl, '_blank', 'noopener')
                    else if(_target.key === 'window')
                        this.cycleTimeOfDay()
                    else if(_target.key === 'shelf')
                        this.open('achievements')
                    else if(_target.key.startsWith('speaker'))
                        this.togglePlay()
                    else
                        this.open(_target.key)
                }
            }
        )
    }

    /**
     * Panel contents
     */
    get views()
    {
        if(this._views)
            return this._views

        this._views = {
            projects: {
                nav: 'Projects',
                title: 'My Projects',
                render: () => `<div class="grid projects">${config.projects.map((_p) => `
                    <article class="card">
                        <div class="thumb" ${_p.image ? `style="background-image:url('${esc(_p.image)}')"` : ''}>${_p.image ? '' : `<span>${esc(_p.title.split(' ').slice(0, 2).map((_w) => _w[0]).join(''))}</span>`}</div>
                        <h3>${esc(_p.title)}</h3>
                        <p>${esc(_p.description) || 'Details coming soon.'}</p>
                        <div class="chips">${chips(_p.tech)}</div>
                        <div class="actions">${button(_p.live, 'Live demo', 'btn primary')}${button(_p.github, 'GitHub')}</div>
                    </article>`).join('')}</div>`
            },

            skills: {
                nav: 'Skills',
                title: 'Skill Wall',
                render: () => `
                    <div class="chips big">${config.skillWall.map((_s, _i) => `<button class="chip tech" type="button" data-skill="${_i}">${esc(_s.name)}</button>`).join('')}</div>
                    <div class="skill-detail muted">Click a technology to see more.</div>`,
                mount: (_root) =>
                {
                    const detail = _root.querySelector('.skill-detail')
                    _root.querySelectorAll('[data-skill]').forEach((_el) => _el.addEventListener('click', () =>
                    {
                        const skill = config.skillWall[_el.dataset.skill]
                        _root.querySelectorAll('[data-skill]').forEach((_o) => _o.classList.toggle('active', _o === _el))
                        detail.classList.remove('muted')
                        detail.innerHTML = `<h3>${esc(skill.name)}</h3>
                            <p>${esc(skill.description) || 'More details coming soon.'}</p>
                            ${skill.level ? `<p><strong>Level:</strong> ${esc(skill.level)}</p>` : ''}`
                    }))
                }
            },

            achievements: {
                nav: 'Achievements',
                title: 'Achievements',
                render: () => config.achievements.length
                    ? `<div class="grid">${config.achievements.map((_a, _i) => `
                        <article class="card cert" data-cert="${_i}" ${_a.image ? 'tabindex="0"' : ''}>
                            <p class="eyebrow">${esc(_a.type)}</p>
                            <h3>${esc(_a.title)}</h3>
                            <p>${esc(_a.description) || 'Details coming soon.'}</p>
                            ${_a.image ? `<img class="cert-img" src="${esc(_a.image)}" alt="${esc(_a.title)} certificate" loading="lazy">` : ''}
                        </article>`).join('')}</div>`
                    : '<p class="muted">Coming soon.</p>',
                mount: (_root) =>
                {
                    _root.querySelectorAll('[data-cert]').forEach((_el) => _el.addEventListener('click', () => _el.classList.toggle('open')))
                }
            },

            about: {
                nav: 'About',
                title: 'About Me',
                render: () => `
                    <div class="about">
                        <h3>${esc(config.name)}</h3>
                        <p class="muted">${esc(config.role)} &middot; ${esc(config.tagline)}</p>
                        <p>${esc(config.summary)}</p>
                        <p>${esc(config.about)}</p>
                        <h4>Education</h4>
                        <p>${esc(config.education.degree)}<br>${esc(config.education.college)}</p>
                        ${config.objective ? `<h4>Career objective</h4><p>${esc(config.objective)}</p>` : ''}
                        <h4>Technical skills</h4>
                        <div class="chips">${chips(config.skills)}</div>
                        <div class="actions">
                            <span data-resume></span>
                            ${button(config.contact.github, 'GitHub')}${button(config.contact.linkedin, 'LinkedIn')}
                            ${config.contact.email ? `<a class="btn" href="mailto:${esc(config.contact.email)}">Email</a>` : ''}
                        </div>
                    </div>`,
                mount: (_root) =>
                {
                    // Show the resume button only if the PDF really exists
                    if(!config.contact.resume)
                        return
                    fetch(config.contact.resume, { method: 'HEAD' })
                        .then((_response) =>
                        {
                            if(_response.ok && /pdf/i.test(_response.headers.get('content-type') || ''))
                                _root.querySelector('[data-resume]').outerHTML = `<a class="btn primary" href="${esc(config.contact.resume)}" download>Download resume</a>`
                        })
                        .catch(() => {})
                }
            },

            contact: {
                nav: 'Contact',
                title: 'Contact',
                render: () => `
                    <div class="actions">
                        ${config.contact.email ? `<a class="btn primary" href="mailto:${esc(config.contact.email)}">${esc(config.contact.email)}</a>` : ''}
                        ${button(config.contact.linkedin, 'LinkedIn')}${button(config.contact.github, 'GitHub')}
                    </div>
                    ${config.contact.email ? `
                    <form class="form" novalidate>
                        <label>Your name<input name="name" type="text" autocomplete="name" required></label>
                        <label>Your email<input name="email" type="email" autocomplete="email" required></label>
                        <label>Message<textarea name="message" rows="4" required></textarea></label>
                        <p class="form-note muted">This opens your email app with the message filled in.</p>
                        <button class="btn primary" type="submit">Send message</button>
                    </form>` : ''}`,
                mount: (_root) =>
                {
                    const form = _root.querySelector('.form')
                    if(!form)
                        return
                    form.addEventListener('submit', (_event) =>
                    {
                        _event.preventDefault()
                        const data = new FormData(form)
                        if(!data.get('name') || !data.get('email') || !data.get('message'))
                        {
                            form.querySelector('.form-note').textContent = 'Please fill in all fields.'
                            return
                        }
                        const subject = `Portfolio message from ${data.get('name')}`
                        const bodyText = `${data.get('message')}\n\nFrom: ${data.get('name')} (${data.get('email')})`
                        window.location.href = `mailto:${config.contact.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyText)}`
                    })
                }
            }
        }

        return this._views
    }
}
