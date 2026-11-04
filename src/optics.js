// Optical Physics & Raytracing Engine for PRISM ECHO
// Snell's Law Refraction, Cauchy Spectral Dispersion, and Mirror Reflections

class OpticalEngine {
    constructor(scene) {
        this.scene = scene;

        // Cauchy parameters for dense optical flint glass
        // n(lambda) = A + B / (lambda^2)
        this.spectrum = [
            { id: 'red', name: 'Ruby', wavelength: 650, hex: 0xef233c, colorStr: '#ef233c', n: 1.625 },
            { id: 'yellow', name: 'Topaz', wavelength: 570, hex: 0xffd166, colorStr: '#ffd166', n: 1.638 },
            { id: 'green', name: 'Emerald', wavelength: 530, hex: 0x06d6a0, colorStr: '#06d6a0', n: 1.646 },
            { id: 'blue', name: 'Sapphire', wavelength: 450, hex: 0x3a86ff, colorStr: '#3a86ff', n: 1.662 },
            { id: 'violet', name: 'Amethyst', wavelength: 400, hex: 0x9d4edd, colorStr: '#9d4edd', n: 1.678 }
        ];

        // Central Rotating Prism State
        this.prismRadius = 2.4;
        this.prismAngle = 0;
        this.targetPrismAngle = 0;
        this.angularVelocity = 0;

        // Container meshes
        this.createPrismMesh();
        this.createRaysGroup();

        // Shard particle pool for crystal fractures
        this.shards = [];
        this.createShardPool();
    }

    createPrismMesh() {
        this.prismGroup = new THREE.Group();

        // Equilateral prism geometry (Cylinder with 3 segments)
        const prismGeo = new THREE.CylinderGeometry(this.prismRadius, this.prismRadius, 1.2, 3, 1, false);
        this.prismMat = new THREE.MeshPhysicalMaterial({
            color: 0xe6f4f8,
            transmission: 0.92,
            opacity: 1,
            transparent: true,
            roughness: 0.05,
            metalness: 0.05,
            ior: 1.64,
            reflectivity: 0.9,
            clearcoat: 1.0,
            clearcoatRoughness: 0.05,
            side: THREE.DoubleSide
        });

        this.prismMesh = new THREE.Mesh(prismGeo, this.prismMat);
        this.prismMesh.rotation.y = Math.PI / 6;
        this.prismGroup.add(this.prismMesh);

        // Subtle glowing wireframe edges
        const edges = new THREE.EdgesGeometry(prismGeo);
        const lineMat = new THREE.LineBasicMaterial({
            color: 0x80dfff,
            transparent: true,
            opacity: 0.8
        });
        const wireframe = new THREE.LineSegments(edges, lineMat);
        this.prismGroup.add(wireframe);

        // Core light seed indicator
        const coreGeo = new THREE.OctahedronGeometry(0.3, 0);
        const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        this.coreLight = new THREE.Mesh(coreGeo, coreMat);
        this.prismGroup.add(this.coreLight);

        this.prismGroup.position.set(0, 0, 0);
        this.scene.add(this.prismGroup);
    }

    createRaysGroup() {
        this.raysGroup = new THREE.Group();
        this.scene.add(this.raysGroup);

        // Line objects for each spectral beam
        this.spectralLines = {};
        this.spectrum.forEach(band => {
            const geo = new THREE.BufferGeometry();
            const posArray = new Float32Array(60 * 3); // Up to 20 segments per beam
            geo.setAttribute('position', new THREE.BufferAttribute(posArray, 3));

            const mat = new THREE.LineBasicMaterial({
                color: band.hex,
                transparent: true,
                opacity: 0.95,
                blending: THREE.AdditiveBlending,
                linewidth: 2
            });

            const line = new THREE.Line(geo, mat);
            line.frustumCulled = false;
            this.raysGroup.add(line);
            this.spectralLines[band.id] = { line, geo, posArray };
        });

        // Incident Pure White Laser Beam
        const incidentGeo = new THREE.BufferGeometry();
        this.incidentPos = new Float32Array(6 * 3);
        incidentGeo.setAttribute('position', new THREE.BufferAttribute(this.incidentPos, 3));
        const incidentMat = new THREE.LineBasicMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.98,
            blending: THREE.AdditiveBlending
        });
        this.incidentLine = new THREE.Line(incidentGeo, incidentMat);
        this.incidentLine.frustumCulled = false;
        this.raysGroup.add(this.incidentLine);
    }

    createShardPool() {
        this.shardMat = new THREE.MeshBasicMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 1,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending
        });
        this.shardGeo = new THREE.BufferGeometry();
        // Tiny triangle shard
        const vertices = new Float32Array([
            -0.15, -0.1, 0,
             0.15, -0.1, 0,
             0.0,   0.2, 0
        ]);
        this.shardGeo.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
    }

    rotateBy(deltaAngle) {
        this.targetPrismAngle += deltaAngle;
    }

    update(delta, elapsed, crystals, mirrors) {
        // Gyroscopic rotational inertia & damping
        const lerpFactor = 1.0 - Math.exp(-14.0 * delta);
        const oldAngle = this.prismAngle;
        this.prismAngle += (this.targetPrismAngle - this.prismAngle) * lerpFactor;
        this.prismGroup.rotation.y = this.prismAngle;

        // Check if rotated past micro-detent step (play acoustic tick)
        if (Math.floor(this.prismAngle * 12) !== Math.floor(oldAngle * 12)) {
            if (window.audioEngine && window.audioEngine.playPrismTick) {
                window.audioEngine.playPrismTick(0.6);
            }
        }

        // Pulse core light
        this.coreLight.scale.setScalar(0.85 + Math.sin(elapsed * 8) * 0.15);

        // Perform Multi-Wavelength Raytracing
        this.traceRays(crystals, mirrors);

        // Update active shattering shards
        this.updateShards(delta);
    }

    traceRays(crystals, mirrors) {
        // Incident beam origin high up on Z
        const incidentOrigin = new THREE.Vector3(0, 0, -18);
        const incidentDir = new THREE.Vector3(0, 0, 1).normalize();

        // Prism entry point near the prism edge facing -Z
        const prismCenter = new THREE.Vector3(0, 0, 0);
        const hitEntry = new THREE.Vector3(0, 0, -this.prismRadius * 0.7);

        // Draw Incident White Beam
        this.incidentPos[0] = incidentOrigin.x;
        this.incidentPos[1] = 0;
        this.incidentPos[2] = incidentOrigin.z;

        this.incidentPos[3] = hitEntry.x;
        this.incidentPos[4] = 0;
        this.incidentPos[5] = hitEntry.z;

        this.incidentLine.geometry.attributes.position.needsUpdate = true;
        this.incidentLine.geometry.setDrawRange(0, 2);

        // Reset hit crystals mapping for this frame
        const crystalHits = {};

        // Trace each spectral band with Cauchy dispersion
        this.spectrum.forEach(band => {
            const data = this.spectralLines[band.id];
            const pos = data.posArray;
            let ptIdx = 0;

            const addPoint = (x, y, z) => {
                pos[ptIdx * 3] = x;
                pos[ptIdx * 3 + 1] = y;
                pos[ptIdx * 3 + 2] = z;
                ptIdx++;
            };

            addPoint(hitEntry.x, 0, hitEntry.z);

            // Refraction through prism:
            // Calculate exit angle based on prism rotation and band.n
            const dispersionDelta = (band.n - 1.625) * 1.8; // Angle delta fan
            const baseAngle = this.prismAngle * 1.6 + Math.PI * 0.5;
            const exitAngle = baseAngle + dispersionDelta;

            let curPos = new THREE.Vector3(
                hitEntry.x + Math.sin(exitAngle) * 0.8,
                0,
                hitEntry.z + Math.cos(exitAngle) * 0.8
            );
            let curDir = new THREE.Vector3(Math.sin(exitAngle), 0, Math.cos(exitAngle)).normalize();

            addPoint(curPos.x, 0, curPos.z);

            // Trace forward through scene (max 3 bounces with mirrors)
            let remainingDist = 28;
            for (let bounce = 0; bounce < 3; bounce++) {
                // Check collision with crystals
                let closestHit = null;
                let closestDist = remainingDist;
                let hitCrystal = null;
                let hitMirror = null;

                // Test crystals
                for (let c = 0; c < crystals.length; c++) {
                    const cry = crystals[c];
                    if (cry.isShattered) continue;

                    // Ray-Sphere distance
                    const toCry = cry.position.clone().sub(curPos);
                    const proj = toCry.dot(curDir);
                    if (proj > 0 && proj < closestDist) {
                        const perpDistSq = toCry.lengthSq() - proj * proj;
                        if (perpDistSq < cry.radius * cry.radius) {
                            closestDist = proj;
                            closestHit = curPos.clone().addScaledVector(curDir, proj);
                            hitCrystal = cry;
                        }
                    }
                }

                // Test mirrors
                if (mirrors) {
                    for (let m = 0; m < mirrors.length; m++) {
                        const mir = mirrors[m];
                        // Plane intersection
                        const d = (mir.position.clone().sub(curPos)).dot(mir.normal) / curDir.dot(mir.normal);
                        if (d > 0.05 && d < closestDist) {
                            const p = curPos.clone().addScaledVector(curDir, d);
                            // Check mirror extents
                            if (p.distanceTo(mir.position) < mir.size) {
                                closestDist = d;
                                closestHit = p;
                                hitMirror = mir;
                                hitCrystal = null;
                            }
                        }
                    }
                }

                if (closestHit) {
                    addPoint(closestHit.x, 0, closestHit.z);

                    if (hitCrystal) {
                        // Ray struck a crystal!
                        if (!crystalHits[hitCrystal.id]) {
                            crystalHits[hitCrystal.id] = [];
                        }
                        crystalHits[hitCrystal.id].push(band.id);
                        break; // Beam absorbed by crystal resonance
                    } else if (hitMirror) {
                        // Reflect off mirror
                        curPos = closestHit;
                        curDir.reflect(hitMirror.normal);
                        remainingDist -= closestDist;
                    }
                } else {
                    // Reached edge of arena
                    const endPt = curPos.clone().addScaledVector(curDir, remainingDist);
                    addPoint(endPt.x, 0, endPt.z);
                    break;
                }
            }

            data.geo.setDrawRange(0, ptIdx);
            data.geo.attributes.position.needsUpdate = true;
        });

        this.currentCrystalHits = crystalHits;
    }

    spawnCrystalShatter(position, colorHex) {
        const count = 32;
        const mat = new THREE.MeshBasicMaterial({
            color: colorHex,
            transparent: true,
            opacity: 1,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending
        });

        for (let i = 0; i < count; i++) {
            const shard = new THREE.Mesh(this.shardGeo, mat);
            shard.position.copy(position);

            const speed = 4 + Math.random() * 8;
            const angle = Math.random() * Math.PI * 2;
            const vel = new THREE.Vector3(
                Math.cos(angle) * speed,
                Math.random() * 5 + 2,
                Math.sin(angle) * speed
            );

            const rotVel = new THREE.Vector3(
                (Math.random() - 0.5) * 15,
                (Math.random() - 0.5) * 15,
                (Math.random() - 0.5) * 15
            );

            this.scene.add(shard);
            this.shards.push({
                mesh: shard,
                vel: vel,
                rotVel: rotVel,
                life: 1.2,
                maxLife: 1.2
            });
        }
    }

    updateShards(delta) {
        for (let i = this.shards.length - 1; i >= 0; i--) {
            const s = this.shards[i];
            s.life -= delta;

            s.vel.y -= 14.0 * delta; // Gravity
            s.mesh.position.addScaledVector(s.vel, delta);

            s.mesh.rotation.x += s.rotVel.x * delta;
            s.mesh.rotation.y += s.rotVel.y * delta;
            s.mesh.rotation.z += s.rotVel.z * delta;

            const alpha = Math.max(0, s.life / s.maxLife);
            s.mesh.material.opacity = alpha;
            s.mesh.scale.setScalar(alpha);

            if (s.life <= 0) {
                this.scene.remove(s.mesh);
                this.shards.splice(i, 1);
            }
        }
    }
}

window.OpticalEngine = OpticalEngine;
