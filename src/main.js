// PRISM ECHO: Glass & Light - Main Engine Loop & Synesthetic Experience
(function() {
    'use strict';

    class PrismApp {
        constructor() {
            this.canvas = document.getElementById('render-canvas');
            this.shatterFlash = document.getElementById('shatter-flash');
            this.harmonicChord = document.querySelector('.harmonic-chord');
            this.scoreCounter = document.querySelector('.score-counter');
            this.resonanceBar = document.querySelector('.resonance-bar-fill');
            this.hintOverlay = document.getElementById('hint-overlay');
            this.modalScreen = document.getElementById('modal-screen');
            this.modalTitle = document.getElementById('modal-title');
            this.modalDesc = document.querySelector('.modal-desc');
            this.nextPhaseBtn = document.querySelector('.next-phase-btn');

            this.score = 0;
            this.totalShatters = 0;
            this.stage = 1;
            this.hasInteracted = false;

            // Touch / Drag interaction tracking
            this.isDragging = false;
            this.lastPointerX = 0;
            this.lastPointerY = 0;
            this.centerScreen = new THREE.Vector2(window.innerWidth / 2, window.innerHeight / 2);

            this.init();
        }

        init() {
            // Three.js Scene Setup
            this.scene = new THREE.Scene();
            this.scene.background = new THREE.Color(0x020204);
            this.scene.fog = new THREE.FogExp2(0x020204, 0.02);

            this.renderer = new THREE.WebGLRenderer({
                canvas: this.canvas,
                antialias: true,
                powerPreference: 'high-performance'
            });
            this.renderer.setSize(window.innerWidth, window.innerHeight);
            this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2.0));

            // Overhead Angled Perspective Camera
            this.camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.5, 150);
            this.camera.position.set(0, 32, 6);
            this.camera.lookAt(0, 0, 3);

            // Sacred Geometry Ground Grid
            this.createObsidianPlaza();

            // Instantiate Optics & Crystal Managers
            this.optics = new window.OpticalEngine(this.scene);
            this.crystals = new window.CrystalManager(this.scene, this.optics);

            // Lighting
            const ambient = new THREE.AmbientLight(0x1a2332, 0.8);
            this.scene.add(ambient);

            // Pointer & Touch Controls
            this.setupTouchInput();

            // Window resize
            window.addEventListener('resize', () => this.onResize());

            // Modal button
            if (this.nextPhaseBtn) {
                const nextStage = () => {
                    this.crystals.setupStage(this.stage + 1);
                    this.stage = this.crystals.stage;
                    if (this.modalScreen) this.modalScreen.style.display = 'none';
                };
                this.nextPhaseBtn.addEventListener('click', nextStage);
                this.nextPhaseBtn.addEventListener('touchstart', (e) => {
                    e.preventDefault();
                    nextStage();
                });
            }

            // Audio Context initialization on first interaction
            window.addEventListener('pointerdown', () => {
                if (window.audioEngine) {
                    window.audioEngine.init();
                    window.audioEngine.startAmbientVoidDrone();
                }
            }, { once: true });

            this.lastTime = performance.now();
            requestAnimationFrame((t) => this.loop(t));
        }

        createObsidianPlaza() {
            // Dark floor with subtle polar alignment rings
            const floorGeo = new THREE.PlaneGeometry(80, 80);
            const floorMat = new THREE.MeshBasicMaterial({
                color: 0x030306
            });
            const floor = new THREE.Mesh(floorGeo, floorMat);
            floor.rotation.x = -Math.PI / 2;
            floor.position.y = -0.05;
            this.scene.add(floor);

            // Subtle sacred geometry polar guide rings around prism
            [3.5, 7.0, 11.5, 16.0].forEach((r, idx) => {
                const ringGeo = new THREE.RingGeometry(r - 0.03, r + 0.03, 64);
                const ringMat = new THREE.MeshBasicMaterial({
                    color: 0x0e1422,
                    side: THREE.DoubleSide
                });
                const ring = new THREE.Mesh(ringGeo, ringMat);
                ring.rotation.x = -Math.PI / 2;
                ring.position.y = 0.01;
                this.scene.add(ring);
            });
        }

        setupTouchInput() {
            const onDown = (x, y) => {
                this.isDragging = true;
                this.lastPointerX = x;
                this.lastPointerY = y;

                if (!this.hasInteracted) {
                    this.hasInteracted = true;
                    if (this.hintOverlay) this.hintOverlay.style.opacity = '0';
                }
            };

            const onMove = (x, y) => {
                if (!this.isDragging) return;

                // Compute angular delta around center of screen
                const cx = window.innerWidth / 2;
                const cy = window.innerHeight / 2;

                const prevAngle = Math.atan2(this.lastPointerY - cy, this.lastPointerX - cx);
                const newAngle = Math.atan2(y - cy, x - cx);
                let deltaAngle = newAngle - prevAngle;

                // Wrap angle discontinuity
                while (deltaAngle < -Math.PI) deltaAngle += Math.PI * 2;
                while (deltaAngle > Math.PI) deltaAngle -= Math.PI * 2;

                // Also allow horizontal drag delta
                const dragDeltaX = (x - this.lastPointerX) * 0.006;
                const finalDelta = (Math.abs(deltaAngle) > 0.001) ? deltaAngle : dragDeltaX;

                this.optics.rotateBy(finalDelta * 1.5);

                this.lastPointerX = x;
                this.lastPointerY = y;
            };

            const onUp = () => {
                this.isDragging = false;
            };

            // Touch
            window.addEventListener('touchstart', (e) => {
                const t = e.touches[0];
                onDown(t.clientX, t.clientY);
            }, { passive: false });

            window.addEventListener('touchmove', (e) => {
                if (this.isDragging) {
                    const t = e.touches[0];
                    onMove(t.clientX, t.clientY);
                }
            }, { passive: false });

            window.addEventListener('touchend', onUp);
            window.addEventListener('touchcancel', onUp);

            // Mouse
            window.addEventListener('mousedown', (e) => {
                if (e.target.closest('#modal-screen')) return;
                onDown(e.clientX, e.clientY);
            });

            window.addEventListener('mousemove', (e) => {
                onMove(e.clientX, e.clientY);
            });

            window.addEventListener('mouseup', onUp);
        }

        onResize() {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        }

        onShatter(crystal) {
            this.totalShatters++;
            const points = 1000;
            this.score += points;

            if (this.scoreCounter) {
                this.scoreCounter.textContent = this.score.toLocaleString();
            }

            // Screen shatter pulse flash
            if (this.shatterFlash) {
                this.shatterFlash.style.opacity = '1';
                setTimeout(() => { this.shatterFlash.style.opacity = '0'; }, 350);
            }

            // Floating musical notification
            this.spawnFloatText(`${crystal.name.toUpperCase()} SHATTERED! +1000`, crystal.position, crystal.colorStr);
        }

        spawnFloatText(text, worldPos, color = '#ffffff') {
            const screenPos = worldPos.clone().project(this.camera);
            const x = (screenPos.x * 0.5 + 0.5) * window.innerWidth;
            const y = (-(screenPos.y * 0.5) + 0.5) * window.innerHeight;

            const el = document.createElement('div');
            el.className = 'musical-float';
            el.textContent = text;
            el.style.left = `${x}px`;
            el.style.top = `${y}px`;
            el.style.color = color;
            document.body.appendChild(el);

            setTimeout(() => el.remove(), 900);
        }

        updateHarmonics(status) {
            const { resonatingCount, resonatingCrystals } = status;

            // Musical Chord recognition
            if (resonatingCount >= 2 && this.harmonicChord) {
                const names = resonatingCrystals.map(c => c.name.toLowerCase());
                let chordName = 'HARMONIC RESONANCE';

                if (names.includes('ruby') && names.includes('sapphire')) {
                    chordName = 'PERFECT FIFTH (C-G)';
                } else if (names.includes('ruby') && names.includes('topaz')) {
                    chordName = 'MAJOR THIRD (C-E)';
                } else if (names.includes('ruby') && names.includes('amethyst')) {
                    chordName = 'HARMONIC OCTAVE (C-C²)';
                } else if (resonatingCount >= 3) {
                    chordName = 'LIGHT TRIAD CHORD';
                }

                this.harmonicChord.textContent = `✨ ${chordName}`;
                this.harmonicChord.classList.add('active');

                // Bonus score trickle for sustained harmony
                this.score += resonatingCount * 2;
                if (this.scoreCounter) {
                    this.scoreCounter.textContent = this.score.toLocaleString();
                }
            } else if (this.harmonicChord) {
                this.harmonicChord.classList.remove('active');
            }

            // Resonance progress bar fill
            if (this.resonanceBar) {
                let maxCharge = 0;
                for (let i = 0; i < this.crystals.crystals.length; i++) {
                    if (!this.crystals.crystals[i].isShattered) {
                        maxCharge = Math.max(maxCharge, this.crystals.crystals[i].charge);
                    }
                }
                this.resonanceBar.style.width = `${maxCharge}%`;
            }

            // Check stage completion
            if (status.allCleared && !this.stageTransitioning) {
                this.stageTransitioning = true;
                setTimeout(() => {
                    this.showStageClear();
                    this.stageTransitioning = false;
                }, 1000);
            }
        }

        showStageClear() {
            if (this.modalScreen) {
                if (this.modalTitle) this.modalTitle.textContent = `STAGE ${this.stage} PURIFIED`;
                if (this.modalDesc) this.modalDesc.textContent = `The crystalline geometry resonates in perfect harmony. Next harmonic arrangement awaits.`;
                this.modalScreen.style.display = 'flex';
            }
        }

        loop(time) {
            requestAnimationFrame((t) => this.loop(t));

            const delta = Math.min((time - this.lastTime) / 1000, 0.1);
            this.lastTime = time;

            // Optics & Raytracing
            this.optics.update(delta, time * 0.001, this.crystals.crystals, this.crystals.mirrors);

            // Crystal Resonance & Shatters
            const status = this.crystals.update(delta, time * 0.001, this.optics.currentCrystalHits, (c) => this.onShatter(c));

            // Harmonics & UI
            this.updateHarmonics(status);

            // Render Frame
            this.renderer.render(this.scene, this.camera);
        }
    }

    // Launch on load
    window.addEventListener('DOMContentLoaded', () => {
        new PrismApp();
    });
})();
