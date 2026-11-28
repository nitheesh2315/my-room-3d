import * as THREE from 'three'

import Experience from './Experience.js'

/**
 * Invisible click boxes placed over objects of the (single, baked) room mesh:
 * window, bookshelf and the Google Home speaker on the coffee table.
 * Boxes are given in world units as [min, max] corners.
 */
export default class Hotspots
{
    constructor()
    {
        this.experience = new Experience()
        this.scene = this.experience.scene

        this.boxes = {
            window:  { min: [4.1, 1.5, -3.2],   max: [4.8, 5.9, -0.8] },
            shelf:   { min: [-5.05, 0.3, -5.25], max: [-2.8, 5.7, -3.9] },
            speaker: { min: [0.75, 0.85, 0.68], max: [1.3, 1.3, 1.28] }
        }

        this.meshes = {}
        this.material = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })

        for(const _key in this.boxes)
        {
            const { min, max } = this.boxes[_key]
            const size = new THREE.Vector3(max[0] - min[0], max[1] - min[1], max[2] - min[2])
            const mesh = new THREE.Mesh(new THREE.BoxGeometry(size.x, size.y, size.z), this.material)
            mesh.position.set((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2)
            mesh.renderOrder = -1
            this.scene.add(mesh)
            this.meshes[_key] = mesh
        }
    }
}
