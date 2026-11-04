// Target Crystal Entities & Stage Progression Architecture
class CrystalManager {
    constructor(scene, optics) {
        this.scene = scene;
        this.optics = optics;
        this.crystals = [];
        this.mirrors = [];
        this.stage = 1;

        // Stage configurations
        this.setupStage(1);
    }

    createCrystal(id, colorType, position, radius = 1.3) {
        const colorData = {
            ruby: { hex: 0xef233c, str: '#ef233c', name: 'Ruby', band: 'red' },
            yellow: { hex: 0xffd166, str: '#ffd166', name: 'Topaz', band: 'yellow' },
            topaz: { hex: 0xffd166, str: '#ffd166', name: 'Topaz', band: 'yellow' },
            green: { hex: 0x06d6a0, str: '#06d6a0', name: 'Emerald', band: 'green' },
            emerald: { hex: 0x06d6a0, str: '#06d6a0', name: 'Emerald', band: 'green' },
            blue: { hex: 0x3a86ff, str: '#3a86ff', name: 'Sapphire', band: 'blue' },
            sapphire: { hex: 0x3a86ff, str: '#3a86ff', name: 'Sapphire', band: 'blue' },
            violet: { hex: 0x9d4edd, str: '#9d4edd', name: 'Amethyst', band: 'violet' },
            amethyst: { hex: 0x9d4edd, str: '#9d4edd', name: 'Amethyst', band: 'violet' }
        }[colorType.toLowerCase()] || { hex: 0xffffff, str: '#ffffff', name: 'Quartz', band: 'red' };

        const group = new THREE.Group();
        group.position.copy(position);

        // Faceted Octahedron Crystal Body
        const crystalGeo = new THREE.OctahedronGeometry(radius, 0);
        const crystalMat = new THREE.MeshPhysicalMaterial({
            color: colorData.hex,
            emissive: colorData.hex,
            emissiveIntensity: 0.25,
            roughness: 0.1,
            metalness: 0.1,
            transmission: 0.85,
            ior: 1.8,
            transparent: true,
            opacity: 0.95
        });
        const mesh = new THREE.Mesh(crystalGeo, crystalMat);
        group.add(mesh);

        // Glowing Wireframe
        const wire = new THREE.LineSegments(
            new THREE.EdgesGeometry(crystalGeo),
            new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6 })
        );
        group.add(wire);

        // Pulsing Inner Glow Core
        const coreGeo = new THREE.SphereGeometry(radius * 0.45, 12, 12);
        const coreMat = new THREE.MeshBasicMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.7
        });
        const core = new THREE.Mesh(coreGeo, coreMat);
        group.add(core);

        this.scene.add(group);

        const crystalObj = {
            id: id,
            name: colorData.name,
            colorType: colorType,
            band: colorData.band,
            hex: colorData.hex,
            colorStr: colorData.str,
            group: group,
            mesh: mesh,
            core: core,
            position: group.position,
            basePos: position.clone(),
            radius: radius,
            charge: 0,
            isShattered: false
        };

        this.crystals.push(crystalObj);
        return crystalObj;
    }

    createMirror(position, normal, size = 3.2) {
        const group = new THREE.Group();
        group.position.copy(position);

        const geo = new THREE.BoxGeometry(size, 1.4, 0.15);
        const mat = new THREE.MeshStandardMaterial({
            color: 0xccd6e0,
            metalness: 0.98,
            roughness: 0.05
        });
        const mesh = new THREE.Mesh(geo, mat);
        group.add(mesh);

        // Align group to normal vector
        group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal.clone().normalize());

        this.scene.add(group);
        const mirrorObj = {
            group,
            position,
            normal: normal.clone().normalize(),
            size
        };
        this.mirrors.push(mirrorObj);
        return mirrorObj;
    }

    clearCurrentStage() {
        for (let i = 0; i < this.crystals.length; i++) {
            this.scene.remove(this.crystals[i].group);
        }
        for (let i = 0; i < this.mirrors.length; i++) {
            this.scene.remove(this.mirrors[i].group);
        }
        this.crystals = [];
        this.mirrors = [];
    }

    setupStage(stageNum) {
        this.clearCurrentStage();
        this.stage = stageNum;

        if (stageNum === 1) {
            // Stage 1: Introductory Monoliths (3 crystals)
            this.createCrystal('cry_1', 'ruby', new THREE.Vector3(-9, 0, 9));
            this.createCrystal('cry_2', 'green', new THREE.Vector3(0, 0, 12));
            this.createCrystal('cry_3', 'sapphire', new THREE.Vector3(9, 0, 9));
        } else if (stageNum === 2) {
            // Stage 2: Harmonic Constellation (4 crystals positioned for harmonic dual chords)
            this.createCrystal('cry_1', 'ruby', new THREE.Vector3(-10, 0, 7));
            this.createCrystal('cry_2', 'yellow', new THREE.Vector3(-6, 0, 11));
            this.createCrystal('cry_3', 'sapphire', new THREE.Vector3(6, 0, 11));
            this.createCrystal('cry_4', 'amethyst', new THREE.Vector3(10, 0, 7));
        } else if (stageNum === 3) {
            // Stage 3: Reflection Chambers (with silver planar mirrors)
            this.createCrystal('cry_1', 'ruby', new THREE.Vector3(-11, 0, 10));
            this.createCrystal('cry_2', 'green', new THREE.Vector3(11, 0, 10));
            this.createCrystal('cry_3', 'sapphire', new THREE.Vector3(0, 0, 14));

            // Planar Mirrors bouncing light across the hall
            this.createMirror(new THREE.Vector3(-13, 0, 2), new THREE.Vector3(1, 0, 0.4), 3.4);
            this.createMirror(new THREE.Vector3(13, 0, 2), new THREE.Vector3(-1, 0, 0.4), 3.4);
        } else {
            // Stage 4+: Full Pentatonic Mandala (All 5 crystals)
            const colors = ['ruby', 'yellow', 'green', 'sapphire', 'amethyst'];
            for (let i = 0; i < 5; i++) {
                const angle = (i / 5) * Math.PI * 0.85 + Math.PI * 0.08;
                const r = 11.5;
                const pos = new THREE.Vector3(Math.cos(angle) * r, 0, Math.sin(angle) * r + 2);
                this.createCrystal(`cry_${i}`, colors[i], pos);
            }
        }
    }

    update(delta, elapsed, hitsMapping, onShatterCallback) {
        let resonatingCount = 0;
        let resonatingCrystals = [];

        for (let i = 0; i < this.crystals.length; i++) {
            const cry = this.crystals[i];
            if (cry.isShattered) continue;

            // Gentle floating bob
            cry.group.position.y = Math.sin(elapsed * 2.5 + i) * 0.25;
            cry.group.rotation.y += delta * 0.8;
            cry.group.rotation.x = Math.sin(elapsed * 1.5 + i) * 0.15;

            // Check if ray is hitting this crystal
            const hitBands = hitsMapping[cry.id] || [];
            const isMatched = hitBands.includes(cry.band);

            if (isMatched) {
                // Charge resonance
                const chargeRate = 50.0;
                cry.charge = Math.min(100, cry.charge + delta * chargeRate);
                resonatingCount++;
                resonatingCrystals.push(cry);

                // Pulse core and mesh intensity
                cry.mesh.material.emissiveIntensity = 0.3 + (cry.charge / 100) * 1.4;
                cry.core.scale.setScalar(0.45 + (cry.charge / 100) * 0.5);

                // Audio continuous singing bowl resonance
                if (window.audioEngine) {
                    window.audioEngine.setCrystalCharge(cry.id, cry.charge / 100, cry.colorType);
                }

                // Check 100% full charge -> SHATTER!
                if (cry.charge >= 100) {
                    cry.isShattered = true;
                    this.scene.remove(cry.group);

                    // Explode shards
                    this.optics.spawnCrystalShatter(cry.position, cry.hex);

                    // Audio glass fracture
                    if (window.audioEngine) {
                        window.audioEngine.playCrystalShatter(cry.colorType);
                    }

                    if (onShatterCallback) onShatterCallback(cry);
                }
            } else {
                // Cool down when not hit
                if (cry.charge > 0) {
                    cry.charge = Math.max(0, cry.charge - delta * 28.0);
                    cry.mesh.material.emissiveIntensity = 0.25 + (cry.charge / 100) * 0.3;
                    if (window.audioEngine) {
                        window.audioEngine.setCrystalCharge(cry.id, cry.charge / 100, cry.colorType);
                    }
                }
            }
        }

        // Return harmonic resonance info
        return {
            resonatingCount,
            resonatingCrystals,
            allCleared: this.crystals.every(c => c.isShattered)
        };
    }
}

window.CrystalManager = CrystalManager;
