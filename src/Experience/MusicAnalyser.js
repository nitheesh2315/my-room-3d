import audioState from './audioState.js'

/**
 * Reads the frequencies of the playing <audio> with the Web Audio API.
 * If the browser blocks that, it falls back to a soft synthetic beat so the visuals still move.
 */
export default class MusicAnalyser
{
    constructor(_audio)
    {
        this.audio = _audio
        this.context = null
        this.analyser = null
        this.data = null
        this.fake = false
        this.running = false
        this.edges = []

        for(let i = 0; i <= 32; i++)
            this.edges.push(Math.max(i + 1, Math.round(Math.pow(150, i / 32))))

        this.tick = this.tick.bind(this)
        this.audio.addEventListener('play', () => this.start())
        this.audio.addEventListener('pause', () => { audioState.playing = false })
    }

    setup()
    {
        if(this.context || this.fake)
            return

        try
        {
            const AudioContext = window.AudioContext || window.webkitAudioContext
            this.context = new AudioContext()
            const source = this.context.createMediaElementSource(this.audio)
            this.analyser = this.context.createAnalyser()
            this.analyser.fftSize = 512
            this.analyser.smoothingTimeConstant = 0.75
            source.connect(this.analyser)
            this.analyser.connect(this.context.destination)
            this.data = new Uint8Array(this.analyser.frequencyBinCount)
        }
        catch(_error)
        {
            this.fake = true
        }
    }

    start()
    {
        this.setup()
        if(this.context && this.context.state === 'suspended')
            this.context.resume()

        audioState.playing = true
        if(!this.running)
        {
            this.running = true
            requestAnimationFrame(this.tick)
        }
    }

    tick(_time)
    {
        const bars = audioState.bars

        if(audioState.playing)
        {
            if(this.analyser && !this.fake)
            {
                this.analyser.getByteFrequencyData(this.data)

                let total = 0
                for(let i = 0; i < 32; i++)
                {
                    let sum = 0
                    const from = this.edges[i]
                    const to = Math.max(this.edges[i + 1], from + 1)
                    for(let j = from; j < to && j < this.data.length; j++)
                        sum += this.data[j]
                    const value = sum / (to - from) / 255
                    bars[i] = Math.max(value, bars[i] * 0.86)
                    total += bars[i]
                }

                let bass = 0
                for(let j = 1; j <= 4; j++)
                    bass += this.data[j]
                bass = Math.pow(bass / 4 / 255, 1.4)

                audioState.bass = Math.max(bass, audioState.bass * 0.8)
                audioState.level = total / 32
            }
            else
            {
                // Synthetic beat (about 100 bpm)
                const t = _time / 1000
                const beat = Math.pow(Math.max(0, Math.sin(t * Math.PI * 1.65)), 3)
                audioState.bass = Math.max(beat, audioState.bass * 0.85)
                audioState.level = 0.25 + beat * 0.3
                for(let i = 0; i < 32; i++)
                    bars[i] = Math.max(0.15 + 0.5 * Math.abs(Math.sin(t * 2 + i * 0.7)) * (1 - i / 48), bars[i] * 0.86)
            }
        }
        else
        {
            // Fade out
            audioState.bass *= 0.9
            audioState.level *= 0.9
            for(let i = 0; i < 32; i++)
                bars[i] *= 0.9

            if(audioState.level < 0.005 && audioState.bass < 0.005)
            {
                this.running = false
                return
            }
        }

        requestAnimationFrame(this.tick)
    }
}
