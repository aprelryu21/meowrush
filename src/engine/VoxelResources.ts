import * as THREE from 'three';

class VoxelResources {
  public readonly unitBox = new THREE.BoxGeometry(1, 1, 1);
  public readonly shadowPlane = new THREE.PlaneGeometry(1, 1);

  private lambertCache = new Map<string, THREE.MeshLambertMaterial>();
  private basicCache = new Map<string, THREE.MeshBasicMaterial>();
  private noiseTexCache = new Map<string, THREE.CanvasTexture>();
  private skyTexCache = new Map<string, THREE.CanvasTexture>();
  private shadowMaterial: THREE.MeshBasicMaterial | null = null;
  private checkeredTexture: THREE.CanvasTexture | null = null;
  private windowTexture: THREE.CanvasTexture | null = null;

  public getLambert(color: number, emissive = 0x000000, opacity = 1): THREE.MeshLambertMaterial {
    const key = `${color}_${emissive}_${opacity}`;
    let mat = this.lambertCache.get(key);
    if (!mat) {
      mat = new THREE.MeshLambertMaterial({
        color,
        emissive,
        transparent: opacity < 1,
        opacity
      });
      this.lambertCache.set(key, mat);
    }
    return mat;
  }

  public getTexturedLambert(color: number, contrast = 10): THREE.MeshLambertMaterial {
    const key = `tex_${color}_${contrast}`;
    let mat = this.lambertCache.get(key);
    if (!mat) {
      const tex = this.getVoxelTileTexture(color, 1, 1, contrast);
      mat = new THREE.MeshLambertMaterial({ map: tex });
      this.lambertCache.set(key, mat);
    }
    return mat;
  }

  /**
   * Gradient sky dome texture bergaya voxel (dengan bintang berkedip untuk malam hari).
   */
  public getSkyDomeTexture(topHex: number, horizonHex: number, isNight: boolean): THREE.CanvasTexture {
    const key = `${topHex}_${horizonHex}_${isNight ? 'n' : 'd'}`;
    const cached = this.skyTexCache.get(key);
    if (cached) return cached;

    const w = 128;
    const h = 128;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const topCol = '#' + topHex.toString(16).padStart(6, '0');
      const horCol = '#' + horizonHex.toString(16).padStart(6, '0');
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, topCol);
      grad.addColorStop(0.52, horCol);
      grad.addColorStop(1, horCol);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Subtle atmospheric horizontal bands (stylized voxel sky)
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      for (let y = 16; y < 70; y += 12) {
        ctx.fillRect(0, y, w, 3);
      }

      if (isNight) {
        let seed = 7919;
        const rand = () => {
          seed = (seed * 16807) % 2147483647;
          return (seed - 1) / 2147483646;
        };
        for (let i = 0; i < 90; i++) {
          const sx = Math.floor(rand() * w);
          const sy = Math.floor(rand() * (h * 0.5));
          const sz = rand() < 0.2 ? 2 : 1;
          ctx.fillStyle = rand() < 0.3 ? '#fef08a' : '#f8fafc';
          ctx.fillRect(sx, sy, sz, sz);
        }
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.LinearFilter;
    this.skyTexCache.set(key, tex);
    return tex;
  }

  public getBasic(color: number, opacity = 1): THREE.MeshBasicMaterial {
    const key = `${color}_${opacity}`;
    let mat = this.basicCache.get(key);
    if (!mat) {
      mat = new THREE.MeshBasicMaterial({
        color,
        transparent: opacity < 1,
        opacity
      });
      this.basicCache.set(key, mat);
    }
    return mat;
  }

  /**
   * Tekstur voxel ala Minecraft (NearestFilter) agar tanah & jalan terlihat kotak-kotak tajam dan hidup.
   */
  public getVoxelTileTexture(baseHex: number, repeatX = 1, repeatY = 1, contrast = 14): THREE.CanvasTexture {
    const key = `${baseHex}_${repeatX}_${repeatY}_${contrast}`;
    const cached = this.noiseTexCache.get(key);
    if (cached) return cached;

    const size = 16;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const base = new THREE.Color(baseHex);
    const r0 = Math.round(base.r * 255);
    const g0 = Math.round(base.g * 255);
    const b0 = Math.round(base.b * 255);

    if (ctx) {
      let seed = baseHex ^ 0x5f3759df;
      const rand = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return (seed & 0xffff) / 0xffff;
      };
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const delta = Math.round((rand() * 2 - 1) * contrast);
          const r = Math.max(0, Math.min(255, r0 + delta));
          const g = Math.max(0, Math.min(255, g0 + delta));
          const b = Math.max(0, Math.min(255, b0 + delta));
          ctx.fillStyle = `rgb(${r},${g},${b})`;
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    this.noiseTexCache.set(key, tex);
    return tex;
  }

  public getBuildingWindowTexture(): THREE.CanvasTexture {
    if (!this.windowTexture) {
      const canvas = document.createElement('canvas');
      canvas.width = 16;
      canvas.height = 16;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, 16, 16);
        // Subtle voxel brick shading
        ctx.fillStyle = 'rgba(0,0,0,0.08)';
        for (let y = 0; y < 16; y += 4) {
          ctx.fillRect(0, y, 16, 1);
        }
        // Voxel windows
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(3, 3, 4, 4);
        ctx.fillRect(9, 3, 4, 4);
        ctx.fillRect(3, 9, 4, 4);
        ctx.fillRect(9, 9, 4, 4);
        // Window frames
        ctx.fillStyle = 'rgba(15,23,42,0.45)';
        ctx.fillRect(3, 6, 4, 1);
        ctx.fillRect(9, 6, 4, 1);
        ctx.fillRect(3, 12, 4, 1);
        ctx.fillRect(9, 12, 4, 1);
      }
      const tex = new THREE.CanvasTexture(canvas);
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
      this.windowTexture = tex;
    }
    return this.windowTexture;
  }

  public getBlobShadowMaterial(): THREE.MeshBasicMaterial {
    if (!this.shadowMaterial) {
      const size = 64;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
        grad.addColorStop(0, 'rgba(15, 23, 42, 0.52)');
        grad.addColorStop(0.65, 'rgba(15, 23, 42, 0.25)');
        grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, size, size);
      }
      const tex = new THREE.CanvasTexture(canvas);
      this.shadowMaterial = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        depthWrite: false
      });
    }
    return this.shadowMaterial;
  }

  public getCheckeredTexture(): THREE.CanvasTexture {
    if (!this.checkeredTexture) {
      const canvas = document.createElement('canvas');
      canvas.width = 64;
      canvas.height = 64;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        for (let y = 0; y < 4; y++) {
          for (let x = 0; x < 4; x++) {
            ctx.fillStyle = (x + y) % 2 === 0 ? '#ffffff' : '#0f172a';
            ctx.fillRect(x * 16, y * 16, 16, 16);
          }
        }
      }
      const tex = new THREE.CanvasTexture(canvas);
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      this.checkeredTexture = tex;
    }
    return this.checkeredTexture;
  }

  public makeBox(
    w: number,
    h: number,
    d: number,
    color: number,
    x = 0,
    y = 0,
    z = 0,
    emissive = 0x000000,
    opacity = 1
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(this.unitBox, this.getLambert(color, emissive, opacity));
    mesh.scale.set(w, h, d);
    mesh.position.set(x, y, z);
    return mesh;
  }

  public makeTexturedBox(
    w: number,
    h: number,
    d: number,
    color: number,
    x = 0,
    y = 0,
    z = 0,
    contrast = 11
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(this.unitBox, this.getTexturedLambert(color, contrast));
    mesh.scale.set(w, h, d);
    mesh.position.set(x, y, z);
    return mesh;
  }

  public makeSkyDome(topHex: number, horizonHex: number, isNight: boolean, radius = 1400): THREE.Mesh {
    const geo = new THREE.SphereGeometry(radius, 18, 12);
    const mat = new THREE.MeshBasicMaterial({
      map: this.getSkyDomeTexture(topHex, horizonHex, isNight),
      side: THREE.BackSide,
      depthWrite: false,
      fog: false
    });
    return new THREE.Mesh(geo, mat);
  }

  public makeVoxelRainbow(scale = 1): THREE.Group {
    const g = new THREE.Group();
    const colors = [0xef4444, 0xf97316, 0xfacc15, 0x22c55e, 0x38bdf8, 0x8b5cf6];
    const segs = 18;
    colors.forEach((col, band) => {
      const r = (24 - band * 1.15) * scale;
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI;
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r;
        const block = new THREE.Mesh(this.unitBox, this.getBasic(col, 0.72));
        block.scale.set(3.2 * scale, 1.3 * scale, 1.8 * scale);
        block.position.set(x, y, 0);
        block.rotation.z = a - Math.PI / 2;
        g.add(block);
      }
    });
    return g;
  }
}

export const voxelRes = new VoxelResources();
