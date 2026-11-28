import * as THREE from 'three'
import gsap from 'gsap'

import Experience from './Experience.js'
import vertexShader from './shaders/baked/vertex.glsl'
import fragmentShader from './shaders/baked/fragment.glsl'

export default class CoffeeSteam
{
    constructor()
    {
        this.experience = new Experience()
        this.resources = this.experience.resources
        this.debug = this.experience.debug
        this.scene = this.experience.scene
        this.time = this.experience.time

        // Debug
        if(this.debug)
        {
            this.debugFolder = this.debug.addFolder({
                title: 'baked',
                expanded: true
            })
        }

        this.setModel()
    }

    /**
     * Time of day: smoothly blends the baked day / night textures, the lights and the walls' brightness
     */
    setTimeOfDay(_name, _duration = 2.4)
    {
        const presets = {
            morning:   { night: 0.12, neutral: 0.35, tv: 0.25, desk: 0.35, pc: 0.6,  lift: 1.5,  sky: '#10151c' },
            afternoon: { night: 0,    neutral: 0,    tv: 0,    desk: 0,    pc: 0.35, lift: 1.9,  sky: '#141b24' },
            sunset:    { night: 0.5,  neutral: 0,    tv: 0.6,  desk: 1.4,  pc: 0.9,  lift: 1.25, sky: '#1d1117' },
            night:     { night: 1,    neutral: 0,    tv: 0.95, desk: 1.9,  pc: 1.4,  lift: 1,    sky: '#010101' }
        }

        const preset = presets[_name]
        if(!preset)
            return

        this.timeOfDay = _name

        const uniforms = this.model.material.uniforms
        const tween = (_uniform, _value) => gsap.to(_uniform, { value: _value, duration: _duration, ease: 'power2.inOut', overwrite: true })

        tween(uniforms.uNightMix, preset.night)
        tween(uniforms.uNeutralMix, preset.neutral)
        tween(uniforms.uLightTvStrength, preset.tv)
        tween(uniforms.uLightDeskStrength, preset.desk)
        tween(uniforms.uLightPcStrength, preset.pc)
        tween(uniforms.uThemeLift, preset.lift)

        // Sky / background colour
        const renderer = this.experience.renderer.instance
        if(!this.sky)
            this.sky = new THREE.Color(this.experience.renderer.clearColor)
        const target = new THREE.Color(preset.sky)
        gsap.to(this.sky, {
            r: target.r, g: target.g, b: target.b,
            duration: _duration, ease: 'power2.inOut', overwrite: true,
            onUpdate: () => renderer.setClearColor(this.sky, 1)
        })
    }

    /**
     * Theme: smoothly changes wall / floor / frame / light colours ('sunny' or 'midnight')
     */
    setTheme(_name, _duration = 1.6)
    {
        const theme = this.themes[_name]
        if(!theme)
            return

        this.themeName = _name
        const uniforms = this.model.material.uniforms
        const options = { duration: _duration, ease: 'power2.inOut', overwrite: true }

        const colour = (_uniform, _hex) =>
        {
            const target = new THREE.Color(_hex)
            gsap.to(_uniform.value, { r: target.r, g: target.g, b: target.b, ...options })
        }
        const params = (_uniform, _values) => gsap.to(_uniform.value, { x: _values[0], y: _values[1], z: _values[2], w: _values[3], ...options })

        colour(uniforms.uWallTint, theme.wall.tint)
        params(uniforms.uWallParams, theme.wall.params)
        colour(uniforms.uFloorTint, theme.floor.tint)
        params(uniforms.uFloorParams, theme.floor.params)
        colour(uniforms.uFrameTint, theme.frame.tint)
        params(uniforms.uFrameParams, theme.frame.params)
        colour(uniforms.uLightTvColor, theme.lights.tv)
        colour(uniforms.uLightDeskColor, theme.lights.desk)
        colour(uniforms.uLightPcColor, theme.lights.pc)
        gsap.to(uniforms.uLiftAmount, { value: theme.liftAmount, ...options })
    }

    setModel()
    {
        this.model = {}
        
        this.model.mesh = this.resources.items.roomModel.scene.children[0]

        this.model.bakedDayTexture = this.resources.items.bakedDayTexture
        this.model.bakedDayTexture.encoding = THREE.sRGBEncoding
        this.model.bakedDayTexture.flipY = false

        this.model.bakedNightTexture = this.resources.items.bakedNightTexture
        this.model.bakedNightTexture.encoding = THREE.sRGBEncoding
        this.model.bakedNightTexture.flipY = false

        this.model.bakedNeutralTexture = this.resources.items.bakedNeutralTexture
        this.model.bakedNeutralTexture.encoding = THREE.sRGBEncoding
        this.model.bakedNeutralTexture.flipY = false

        this.model.lightMapTexture = this.resources.items.lightMapTexture
        this.model.lightMapTexture.flipY = false

        // Midnight Luxury mask: R = walls, G = floor, B = window frame (generated from the room geometry)
        this.model.themeMaskTexture = this.resources.items.themeMaskTexture
        this.model.themeMaskTexture.flipY = false
        this.model.themeMaskTexture.generateMipmaps = false
        this.model.themeMaskTexture.minFilter = THREE.LinearFilter
        this.model.themeMaskTexture.magFilter = THREE.LinearFilter

        // Themes. tint = colour, params = (reference light, contrast, keep original colour, max brightness)
        // liftAmount = how much the time of day brightens the walls
        this.themes = {
            sunny: {
                wall:  { tint: '#f2c424', params: [0.30, 0.45, 0.0, 0.86] },  // golden yellow
                floor: { tint: '#66381a', params: [0.30, 1.0, 0.03, 0.62] },  // warm wood
                frame: { tint: '#1c120b', params: [0.45, 1.0, 0.2, 0.45] },   // dark brown metal
                liftAmount: 0.3,
                lights: { tv: '#ff9a2a', desk: '#ffb347', pc: '#2b8cff' }
            },
            midnight: {
                wall:  { tint: '#262930', params: [0.25, 0.6, 0.0, 0.28] },   // charcoal grey
                floor: { tint: '#301a0d', params: [0.30, 1.0, 0.03, 0.45] },  // dark walnut
                frame: { tint: '#0d0d0f', params: [0.45, 1.0, 0.25, 0.40] },  // black metal
                liftAmount: 1,
                lights: { tv: '#ff5a0a', desk: '#ff9a3c', pc: '#0082ff' }
            }
        }
        this.themeName = 'sunny'
        const start = this.themes[this.themeName]
        this.theme = {
            wall:  { tint: start.wall.tint,  params: new THREE.Vector4(...start.wall.params) },
            floor: { tint: start.floor.tint, params: new THREE.Vector4(...start.floor.params) },
            frame: { tint: start.frame.tint, params: new THREE.Vector4(...start.frame.params) }
        }

        // Lights: orange + electric blue
        this.colors = { ...start.lights }

        this.model.material = new THREE.ShaderMaterial({
            uniforms:
            {
                uBakedDayTexture: { value: this.model.bakedDayTexture },
                uBakedNightTexture: { value: this.model.bakedNightTexture },
                uBakedNeutralTexture: { value: this.model.bakedNeutralTexture },
                uLightMapTexture: { value: this.model.lightMapTexture },

                uNightMix: { value: 1 },
                uNeutralMix: { value: 0 },

                uThemeMaskTexture: { value: this.model.themeMaskTexture },
                uThemeMix: { value: 1 },
                uThemeLift: { value: 1 },
                uLiftAmount: { value: start.liftAmount },
                uWallTint: { value: new THREE.Color(this.theme.wall.tint) },
                uWallParams: { value: this.theme.wall.params },
                uFloorTint: { value: new THREE.Color(this.theme.floor.tint) },
                uFloorParams: { value: this.theme.floor.params },
                uFrameTint: { value: new THREE.Color(this.theme.frame.tint) },
                uFrameParams: { value: this.theme.frame.params },

                uLightTvColor: { value: new THREE.Color(this.colors.tv) },
                uLightTvStrength: { value: 0.95 },

                uLightDeskColor: { value: new THREE.Color(this.colors.desk) },
                uLightDeskStrength: { value: 1.9 },

                uLightPcColor: { value: new THREE.Color(this.colors.pc) },
                uLightPcStrength: { value: 1.4 }
            },
            vertexShader: vertexShader,
            fragmentShader: fragmentShader
        })

        this.model.mesh.traverse((_child) =>
        {
            if(_child instanceof THREE.Mesh)
            {
                _child.material = this.model.material
            }
        })

        this.scene.add(this.model.mesh)
        
        // Debug
        if(this.debug)
        {
            this.debugFolder
                .addInput(
                    this.model.material.uniforms.uNightMix,
                    'value',
                    { label: 'uNightMix', min: 0, max: 1 }
                )

            this.debugFolder
                .addInput(
                    this.model.material.uniforms.uNeutralMix,
                    'value',
                    { label: 'uNeutralMix', min: 0, max: 1 }
                )

            this.debugFolder
                .addInput(
                    this.colors,
                    'tv',
                    { view: 'color' }
                )
                .on('change', () =>
                {
                    this.model.material.uniforms.uLightTvColor.value.set(this.colors.tv)
                })

            this.debugFolder
                .addInput(
                    this.model.material.uniforms.uLightTvStrength,
                    'value',
                    { label: 'uLightTvStrength', min: 0, max: 3 }
                )

            this.debugFolder
                .addInput(
                    this.colors,
                    'desk',
                    { view: 'color' }
                )
                .on('change', () =>
                {
                    this.model.material.uniforms.uLightDeskColor.value.set(this.colors.desk)
                })

            this.debugFolder
                .addInput(
                    this.model.material.uniforms.uLightDeskStrength,
                    'value',
                    { label: 'uLightDeskStrength', min: 0, max: 3 }
                )

            this.debugFolder
                .addInput(
                    this.colors,
                    'pc',
                    { view: 'color' }
                )
                .on('change', () =>
                {
                    this.model.material.uniforms.uLightPcColor.value.set(this.colors.pc)
                })

            this.debugFolder
                .addInput(
                    this.model.material.uniforms.uLightPcStrength,
                    'value',
                    { label: 'uLightPcStrength', min: 0, max: 3 }
                )
        }
    }
}