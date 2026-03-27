import * as THREE from 'three';

export class World {
    constructor(scene) {
        this.scene = scene;
        this.buildings = [];
        this.buildCity();
        this.setupLighting();
    }

    setupLighting() {
        this.scene.fog = new THREE.FogExp2(0x0a0a10, 0.02); // Thicker, darker fog
        
        const ambient = new THREE.AmbientLight(0x222233, 1.5); // Moonlight blue
        this.scene.add(ambient);

        const moonLight = new THREE.DirectionalLight(0x88bbff, 1.0);
        moonLight.position.set(50, 100, 50);
        this.scene.add(moonLight);

        // Ground with a darker texture
        const groundGeo = new THREE.PlaneGeometry(300, 300);
        const groundMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.8 });
        const ground = new THREE.Mesh(groundGeo, groundMat);
        ground.rotation.x = -Math.PI / 2;
        this.scene.add(ground);
    }

    buildCity() {
        const textureLoader = new THREE.TextureLoader();
        const lydexLogo = textureLoader.load('https://lydex-rabat.ma/demo/images/logo.png');

        for (let i = 0; i < 60; i++) {
            const h = Math.random() * 40 + 15;
            const geo = new THREE.BoxGeometry(12, h, 12);
            // Slightly varying dark colors for buildings
            const color = new THREE.Color().setHSL(0, 0, Math.random() * 0.1 + 0.1);
            const mat = new THREE.MeshStandardMaterial({ color: color, roughness: 0.9 });
            
            const building = new THREE.Mesh(geo, mat);
            building.position.set((Math.random() - 0.5) * 200, h / 2, (Math.random() - 0.5) * 200);
            this.scene.add(building);
            this.buildings.push(building);

            // Add Lydex flags to random buildings
            if (Math.random() > 0.7) {
                const flagGeo = new THREE.PlaneGeometry(10, 5);
                const flagMat = new THREE.MeshBasicMaterial({ map: lydexLogo, side: THREE.DoubleSide, transparent: true });
                const flag = new THREE.Mesh(flagGeo, flagMat);
                flag.position.set(0, h/2 + 2, 6.1);
                building.add(flag);
            }
        }
    }
}