import * as THREE from "three";

export type MascotInstance = {
  group: THREE.Group;
  dispose: () => void;
  animate: (time: number) => void;
};

type RadiusProfile = readonly number[];

type SoftFormDeformer = (
  position: THREE.Vector3,
  unitPosition: THREE.Vector3,
) => void;

type Ellipsoid = {
  rx: number;
  ry: number;
  rz: number;
};

type MovingPart = {
  object: THREE.Object3D;
  position: THREE.Vector3;
  quaternion: THREE.Quaternion;
};

const CREAM = 0xe7dec8;
const CREAM_LIGHT = 0xfffbef;
const CREAM_SHADOW = 0xd1c5aa;
const DEEP_GREEN = 0x18382f;

const v3 = (x: number, y: number, z = 0) => new THREE.Vector3(x, y, z);

/**
 * Builds the Forever Grateful character as a self-contained procedural sculpture.
 *
 * Coordinates intentionally match the consuming scene: +X right, +Y up and +Z
 * toward the viewer. The authored front view is designed for an orthographic
 * camera near (0, 0, 10), but all major forms have modeled depth.
 */
export function createMascot(): MascotInstance {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  let disposed = false;

  const rememberGeometry = <T extends THREE.BufferGeometry>(geometry: T): T => {
    geometries.add(geometry);
    return geometry;
  };

  const rememberMaterial = <T extends THREE.Material>(material: T): T => {
    materials.add(material);
    return material;
  };

  const vinyl = rememberMaterial(
    new THREE.MeshPhysicalMaterial({
      color: CREAM,
      roughness: 0.58,
      metalness: 0,
      clearcoat: 0.2,
      clearcoatRoughness: 0.72,
    }),
  );
  vinyl.name = "mascot-cream-vinyl";

  const vinylLight = rememberMaterial(
    new THREE.MeshPhysicalMaterial({
      color: CREAM_LIGHT,
      roughness: 0.62,
      clearcoat: 0.12,
      clearcoatRoughness: 0.78,
    }),
  );
  vinylLight.name = "mascot-eye-white";

  const vinylShadow = rememberMaterial(
    new THREE.MeshStandardMaterial({
      color: CREAM_SHADOW,
      roughness: 0.72,
      metalness: 0,
    }),
  );
  vinylShadow.name = "mascot-cream-shadow";

  const detail = rememberMaterial(
    new THREE.MeshStandardMaterial({
      color: DEEP_GREEN,
      roughness: 0.52,
      metalness: 0,
    }),
  );
  detail.name = "mascot-deep-green-detail";

  const group = new THREE.Group();
  group.name = "forever-grateful-mascot";
  group.userData.palette = {
    primary: "#e7dec8",
    highlight: "#f4eedf",
    shadow: "#d1c5aa",
    detail: "#18382f",
  };
  group.userData.authoredBounds = {
    min: [-1.99, -2.07, -0.71],
    max: [2.07, 2.07, 0.95],
  };

  // The drawing is almost square. Compress only the authored sculpture (the
  // public root stays identity) so its measured 4.05 × 4.14-unit silhouette
  // matches that proportion without flattening any Z depth.
  const sculpture = new THREE.Group();
  sculpture.name = "square-silhouette-sculpture";
  sculpture.position.y = -0.1;
  sculpture.scale.y = 0.84;
  group.add(sculpture);

  const addMesh = (
    parent: THREE.Object3D,
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    name: string,
    shadows = true,
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(rememberGeometry(geometry), material);
    mesh.name = name;
    mesh.castShadow = shadows;
    mesh.receiveShadow = shadows;
    parent.add(mesh);
    return mesh;
  };

  const addTube = (
    parent: THREE.Object3D,
    points: readonly THREE.Vector3[],
    radius: number,
    material: THREE.Material,
    name: string,
    tubularSegments = 24,
  ): THREE.Mesh => {
    const curve = new THREE.CatmullRomCurve3(
      points.map((point) => point.clone()),
      false,
      "centripetal",
    );
    const mesh = addMesh(
      parent,
      new THREE.TubeGeometry(curve, tubularSegments, radius, 7, false),
      material,
      name,
    );
    mesh.castShadow = false;
    return mesh;
  };

  // Body volumes are deliberately asymmetrical to preserve the kicked-back pose.
  const bodyRig = new THREE.Group();
  bodyRig.name = "body-rig";
  bodyRig.position.set(0.1, -0.27, -0.12);
  bodyRig.rotation.z = -0.055;
  sculpture.add(bodyRig);

  const torsoEllipsoid: Ellipsoid = { rx: 0.78, ry: 0.88, rz: 0.53 };
  const torso = addMesh(
    bodyRig,
    makeSoftFormGeometry(torsoEllipsoid, (position, unit) => {
      const shoulder = THREE.MathUtils.smoothstep(unit.y, 0.2, 0.92);
      const belly = Math.max(0, 1 - unit.y * unit.y);
      position.x *= 1 + shoulder * 0.12 + belly * 0.05;
      position.y += belly * 0.035 - Math.max(0, -unit.y) * 0.045;
      position.z *= 1 + belly * 0.1;
    }),
    vinyl,
    "baggy-torso",
  );
  torso.position.set(0.04, 0.02, 0);

  const hip = addMesh(
    bodyRig,
    makeVariableTubeGeometry(
      [v3(-0.47, -0.52, -0.02), v3(0.02, -0.69, 0.04), v3(0.58, -0.62, 0)],
      [0.46, 0.52, 0.43],
      28,
      14,
      0.9,
    ),
    vinyl,
    "baggy-hip-volume",
  );
  hip.rotation.x = -0.04;

  // Rear and front legs overlap at different Z depths to communicate the seated pose.
  const rearLeg = addMesh(
    bodyRig,
    makeVariableTubeGeometry(
      [
        v3(-0.32, -0.55, -0.2),
        v3(-0.75, -0.77, -0.16),
        v3(-1.17, -0.58, -0.1),
        v3(-1.4, -0.45, -0.05),
      ],
      [0.43, 0.49, 0.4, 0.28],
      34,
      14,
      0.86,
    ),
    vinyl,
    "rear-baggy-trouser-leg",
  );
  rearLeg.renderOrder = 1;

  const frontLeg = addMesh(
    bodyRig,
    makeVariableTubeGeometry(
      [
        v3(0.27, -0.58, 0.14),
        v3(0.04, -0.98, 0.26),
        v3(-0.31, -1.23, 0.42),
        v3(-0.54, -1.18, 0.52),
      ],
      [0.47, 0.53, 0.45, 0.31],
      36,
      15,
      0.94,
    ),
    vinyl,
    "front-baggy-trouser-leg",
  );
  frontLeg.renderOrder = 2;

  addTube(
    bodyRig,
    [v3(-0.56, -0.71, 0.43), v3(-0.82, -0.73, 0.46), v3(-1.04, -0.61, 0.44)],
    0.022,
    detail,
    "rear-trouser-fold",
    18,
  );
  addTube(
    bodyRig,
    [v3(0.1, -0.96, 0.68), v3(-0.17, -1.15, 0.73), v3(-0.39, -1.16, 0.75)],
    0.024,
    detail,
    "front-trouser-fold",
    18,
  );

  // Sleeves use tapered swept surfaces, giving the elbows a genuinely curved volume.
  addMesh(
    bodyRig,
    makeVariableTubeGeometry(
      [
        v3(-0.58, 0.4, 0.05),
        v3(-0.91, 0.46, 0.17),
        v3(-1.17, 0.72, 0.33),
        v3(-1.27, 0.85, 0.39),
      ],
      [0.34, 0.36, 0.3, 0.22],
      30,
      13,
      0.82,
    ),
    vinyl,
    "left-baggy-sleeve",
  );
  addMesh(
    bodyRig,
    makeVariableTubeGeometry(
      [
        v3(0.63, 0.31, 0.04),
        v3(0.98, 0.2, 0.15),
        v3(1.21, 0.48, 0.31),
        v3(1.34, 0.68, 0.39),
      ],
      [0.34, 0.37, 0.3, 0.21],
      30,
      13,
      0.82,
    ),
    vinyl,
    "right-baggy-sleeve",
  );

  addTube(
    bodyRig,
    [v3(-0.75, 0.34, 0.42), v3(-0.96, 0.51, 0.48), v3(-1.08, 0.67, 0.5)],
    0.021,
    detail,
    "left-sleeve-fold",
    16,
  );
  addTube(
    bodyRig,
    [v3(0.83, 0.24, 0.43), v3(1.03, 0.33, 0.48), v3(1.15, 0.49, 0.5)],
    0.021,
    detail,
    "right-sleeve-fold",
    16,
  );

  // Cream-on-cream overalls: green is restricted to piping, buttons and stitch dots.
  const bibShape = makeBibShape();
  const bib = addMesh(
    bodyRig,
    mapShapeToEllipsoid(bibShape, torsoEllipsoid, 0.045),
    vinylShadow,
    "overalls-bib-panel",
  );
  bib.position.set(0.04, 0.02, 0);
  bib.castShadow = false;

  const strapPaths: readonly (readonly THREE.Vector3[])[] = [
    [v3(-0.48, 0.61, 0.49), v3(-0.36, 0.25, 0.57), v3(-0.24, -0.29, 0.57)],
    [v3(0.52, 0.57, 0.48), v3(0.42, 0.2, 0.57), v3(0.4, -0.34, 0.55)],
  ];
  strapPaths.forEach((path, index) => {
    addTube(bodyRig, path, 0.072, detail, `suspender-${index + 1}-outline`, 22);
    const inset = path.map((point) => point.clone().add(v3(0, 0, 0.015)));
    addTube(bodyRig, inset, 0.047, vinyl, `suspender-${index + 1}-cream`, 22);
  });

  const buttonGeometry = rememberGeometry(new THREE.SphereGeometry(0.057, 14, 10));
  for (const [index, x] of [-0.24, 0.4].entries()) {
    const button = new THREE.Mesh(buttonGeometry, detail);
    button.name = `suspender-button-${index + 1}`;
    button.position.set(x + 0.04, -0.25, 0.61);
    button.scale.z = 0.45;
    button.castShadow = false;
    bodyRig.add(button);
  }

  const pocketShape = new THREE.Shape();
  pocketShape.moveTo(0.14, -0.32);
  pocketShape.bezierCurveTo(0.3, -0.37, 0.48, -0.39, 0.57, -0.31);
  pocketShape.lineTo(0.52, -0.72);
  pocketShape.bezierCurveTo(0.35, -0.81, 0.17, -0.77, 0.08, -0.64);
  pocketShape.closePath();
  const pocket = addMesh(
    bodyRig,
    mapShapeToEllipsoid(pocketShape, { rx: 0.86, ry: 0.92, rz: 0.56 }, 0.065),
    vinyl,
    "dotted-right-hip-panel",
  );
  pocket.position.set(0.04, 0.02, 0.02);
  pocket.castShadow = false;

  const stitchGeometry = rememberGeometry(new THREE.SphereGeometry(0.025, 10, 7));
  const stitchRows = [
    [0.2, -0.45],
    [0.32, -0.47],
    [0.44, -0.47],
    [0.18, -0.56],
    [0.3, -0.58],
    [0.42, -0.58],
    [0.16, -0.67],
    [0.28, -0.69],
    [0.4, -0.67],
  ] as const;
  stitchRows.forEach(([x, y], index) => {
    const dot = new THREE.Mesh(stitchGeometry, detail);
    dot.name = `hip-panel-stitch-${index + 1}`;
    dot.position.set(
      x + 0.04,
      y + 0.02,
      ellipsoidFrontZ(x, y, { rx: 0.86, ry: 0.92, rz: 0.56 }) + 0.11,
    );
    dot.scale.z = 0.45;
    dot.castShadow = false;
    bodyRig.add(dot);
  });

  addTube(
    bodyRig,
    [v3(-0.42, -0.36, 0.59), v3(0.02, -0.43, 0.65), v3(0.49, -0.36, 0.59)],
    0.024,
    detail,
    "bib-lower-seam",
    22,
  );

  // The two soles are authored as beveled custom contours, not flattened spheres.
  const rearShoe = createShoe({
    parent: bodyRig,
    addMesh,
    rememberGeometry,
    cream: vinyl,
    creamShadow: vinylShadow,
    detail,
    name: "rear-left-sole",
    position: v3(-1.54, -0.64, 0.3),
    rotation: 0.16,
    scale: v3(0.78, 0.82, 0.78),
  });
  const frontShoe = createShoe({
    parent: bodyRig,
    addMesh,
    rememberGeometry,
    cream: vinyl,
    creamShadow: vinylShadow,
    detail,
    name: "dominant-front-sole",
    position: v3(-0.55, -1.28, 0.7),
    rotation: 0.1,
    scale: v3(0.94, 0.98, 0.96),
  });

  // Four-digit open hands keep the square/starburst outer silhouette of the print.
  const leftHand = createOpenHand({
    parent: bodyRig,
    addMesh,
    cream: vinyl,
    detail,
    name: "left-open-hand",
    position: v3(-1.38, 1.02, 0.54),
    rotation: -0.5,
    handedness: -1,
  });
  const rightHand = createOpenHand({
    parent: bodyRig,
    addMesh,
    cream: vinyl,
    detail,
    name: "right-open-hand",
    position: v3(1.46, 0.88, 0.55),
    rotation: 0.42,
    handedness: 1,
  });

  // Head is offset upper-right and subtly pear-shaped, echoing the drawn contour.
  const headRig = new THREE.Group();
  headRig.name = "head-and-beanie";
  headRig.position.set(0.43, 0.77, 0.2);
  headRig.rotation.z = -0.075;
  sculpture.add(headRig);

  const headEllipsoid: Ellipsoid = { rx: 1.01, ry: 0.75, rz: 0.66 };
  addMesh(
    headRig,
    makeSoftFormGeometry(headEllipsoid, (position, unit) => {
      const lowerCheek = THREE.MathUtils.smoothstep(-unit.y, 0.05, 0.9);
      position.x += lowerCheek * 0.035;
      position.x *= 1 + Math.max(0, -unit.y) * 0.04;
      if (unit.z > 0) position.z *= 1.04;
    }),
    vinyl,
    "tilted-head",
  );

  const leftEyeShape = makeLeftEyeWhiteShape();
  const rightEyeShape = makeRightEyeWhiteShape();
  const leftEye = addMesh(
    headRig,
    mapShapeToEllipsoid(leftEyeShape, headEllipsoid, 0.026),
    vinylLight,
    "left-sleepy-eye-white",
    false,
  );
  leftEye.renderOrder = 6;
  const rightEye = addMesh(
    headRig,
    mapShapeToEllipsoid(rightEyeShape, headEllipsoid, 0.028),
    vinylLight,
    "right-sleepy-eye-white",
    false,
  );
  rightEye.renderOrder = 6;

  // The source has distinct pupil silhouettes: a tight wedge and a long almond drop.
  const leftPupilShape = new THREE.Shape();
  leftPupilShape.moveTo(-0.49, 0.17);
  leftPupilShape.bezierCurveTo(-0.44, 0.22, -0.39, 0.15, -0.42, 0.075);
  leftPupilShape.bezierCurveTo(-0.45, 0.1, -0.48, 0.13, -0.49, 0.17);
  const leftPupil = addMesh(
    headRig,
    mapShapeToEllipsoid(leftPupilShape, headEllipsoid, 0.05),
    detail,
    "left-triangular-pupil",
    false,
  );
  leftPupil.renderOrder = 7;

  const rightPupilShape = new THREE.Shape();
  rightPupilShape.moveTo(0.26, 0.2);
  rightPupilShape.bezierCurveTo(0.33, 0.22, 0.4, 0.11, 0.39, 0.045);
  rightPupilShape.bezierCurveTo(0.32, 0.075, 0.27, 0.14, 0.26, 0.2);
  const rightPupil = addMesh(
    headRig,
    mapShapeToEllipsoid(rightPupilShape, headEllipsoid, 0.052),
    detail,
    "right-almond-pupil",
    false,
  );
  rightPupil.renderOrder = 7;

  const leftLid = surfaceCurve(
    [v3(-0.73, 0.18), v3(-0.57, 0.22), v3(-0.33, 0.2), v3(-0.12, 0.13)],
    headEllipsoid,
    0.055,
  );
  const rightLid = surfaceCurve(
    [v3(-0.03, 0.16), v3(0.21, 0.2), v3(0.51, 0.17), v3(0.73, 0.08)],
    headEllipsoid,
    0.058,
  );
  addTube(headRig, leftLid, 0.026, detail, "left-heavy-eyelid", 18);
  addTube(headRig, rightLid, 0.026, detail, "right-heavy-eyelid", 18);

  const smilePoints = surfaceCurve(
    [
      v3(-0.69, -0.22),
      v3(-0.45, -0.37),
      v3(-0.08, -0.48),
      v3(0.32, -0.45),
      v3(0.69, -0.27),
    ],
    headEllipsoid,
    0.06,
  );
  addTube(headRig, smilePoints, 0.034, detail, "broad-curved-smile", 30);

  const smileTipGeometry = rememberGeometry(new THREE.SphereGeometry(0.046, 12, 8));
  const smileTip = new THREE.Mesh(smileTipGeometry, detail);
  smileTip.name = "smile-corner";
  smileTip.position.copy(smilePoints.at(-1) ?? v3(0.69, -0.27, 0.5));
  smileTip.scale.set(0.75, 1.35, 0.5);
  smileTip.rotation.z = -0.34;
  smileTip.castShadow = false;
  headRig.add(smileTip);

  const noseCurve = surfaceCurve(
    [v3(-0.08, -0.02), v3(-0.02, -0.09), v3(0.05, -0.05)],
    headEllipsoid,
    0.058,
  );
  addTube(headRig, noseCurve, 0.022, detail, "small-nose-crease", 12);

  const freckleGeometry = rememberGeometry(new THREE.SphereGeometry(0.018, 9, 6));
  [
    [0.53, -0.05],
    [0.62, -0.02],
    [-0.68, -0.05],
  ].forEach(([x, y], index) => {
    const freckle = new THREE.Mesh(freckleGeometry, detail);
    freckle.name = `face-freckle-${index + 1}`;
    freckle.position.set(
      x,
      y,
      ellipsoidFrontZ(x, y, headEllipsoid) + 0.06,
    );
    freckle.scale.z = 0.5;
    freckle.castShadow = false;
    headRig.add(freckle);
  });

  createBeanie({
    parent: headRig,
    addMesh,
    rememberGeometry,
    cream: vinyl,
    creamShadow: vinylShadow,
    detail,
  });

  const movingParts: MovingPart[] = [leftHand, rightHand, frontShoe, rearShoe].map(
    (object) => ({
      object,
      position: object.position.clone(),
      quaternion: object.quaternion.clone(),
    }),
  );
  const motionQuaternion = new THREE.Quaternion();
  const motionEuler = new THREE.Euler();

  const resetMovingParts = () => {
    movingParts.forEach(({ object, position, quaternion }) => {
      object.position.copy(position);
      object.quaternion.copy(quaternion);
    });
  };

  const animate = (time: number) => {
    resetMovingParts();
    if (!Number.isFinite(time) || time === 0) return;

    const leftWave = Math.sin(time * 0.86) * 0.055;
    const rightWave = Math.sin(time * 0.79) * -0.05;
    const footPulse = Math.sin(time * 0.57) * 0.026;

    motionEuler.set(0, 0, leftWave);
    motionQuaternion.setFromEuler(motionEuler);
    leftHand.quaternion.multiply(motionQuaternion);
    leftHand.position.y += Math.sin(time * 0.86) * 0.012;

    motionEuler.set(0, 0, rightWave);
    motionQuaternion.setFromEuler(motionEuler);
    rightHand.quaternion.multiply(motionQuaternion);
    rightHand.position.y += Math.sin(time * 0.79) * 0.01;

    motionEuler.set(footPulse * 0.2, 0, footPulse);
    motionQuaternion.setFromEuler(motionEuler);
    frontShoe.quaternion.multiply(motionQuaternion);
    frontShoe.position.y += Math.sin(time * 0.57) * 0.009;

    motionEuler.set(-footPulse * 0.14, 0, -footPulse * 0.6);
    motionQuaternion.setFromEuler(motionEuler);
    rearShoe.quaternion.multiply(motionQuaternion);
  };

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    geometries.forEach((geometry) => geometry.dispose());
    materials.forEach((material) => material.dispose());
    group.clear();
  };

  animate(0);
  group.updateMatrixWorld(true);

  return { group, dispose, animate };
}

function makeSoftFormGeometry(
  ellipsoid: Ellipsoid,
  deform?: SoftFormDeformer,
  widthSegments = 40,
  heightSegments = 28,
): THREE.BufferGeometry {
  const geometry = new THREE.SphereGeometry(1, widthSegments, heightSegments);
  const attribute = geometry.getAttribute("position");
  const position = new THREE.Vector3();
  const unitPosition = new THREE.Vector3();

  for (let index = 0; index < attribute.count; index += 1) {
    unitPosition.fromBufferAttribute(attribute, index);
    position.set(
      unitPosition.x * ellipsoid.rx,
      unitPosition.y * ellipsoid.ry,
      unitPosition.z * ellipsoid.rz,
    );
    deform?.(position, unitPosition);
    attribute.setXYZ(index, position.x, position.y, position.z);
  }

  attribute.needsUpdate = true;
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

function makeVariableTubeGeometry(
  controlPoints: readonly THREE.Vector3[],
  radii: RadiusProfile,
  tubularSegments = 28,
  radialSegments = 12,
  depthScale = 1,
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(
    controlPoints.map((point) => point.clone()),
    false,
    "centripetal",
  );
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const center = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const binormal = new THREE.Vector3();
  const vertex = new THREE.Vector3();

  for (let segment = 0; segment <= tubularSegments; segment += 1) {
    const t = segment / tubularSegments;
    curve.getPointAt(t, center);
    const radius = sampleProfile(radii, t);
    normal.copy(frames.normals[segment]);
    binormal.copy(frames.binormals[segment]);

    for (let side = 0; side <= radialSegments; side += 1) {
      const angle = (side / radialSegments) * Math.PI * 2;
      vertex
        .copy(center)
        .addScaledVector(normal, Math.cos(angle) * radius)
        .addScaledVector(binormal, Math.sin(angle) * radius);
      positions.push(vertex.x, vertex.y, vertex.z * depthScale);
      uvs.push(t, side / radialSegments);
    }
  }

  const ringSize = radialSegments + 1;
  for (let segment = 0; segment < tubularSegments; segment += 1) {
    for (let side = 0; side < radialSegments; side += 1) {
      const a = segment * ringSize + side;
      const b = (segment + 1) * ringSize + side;
      const c = (segment + 1) * ringSize + side + 1;
      const d = segment * ringSize + side + 1;
      // Ring order follows the outward Frenet normal. Reversing this order
      // makes the sweep appear hollow under Three's default FrontSide culling.
      indices.push(a, d, b, b, d, c);
    }
  }

  curve.getPointAt(0, center);
  const startCenter = positions.length / 3;
  positions.push(center.x, center.y, center.z * depthScale);
  uvs.push(0.5, 0.5);
  curve.getPointAt(1, center);
  const endCenter = positions.length / 3;
  positions.push(center.x, center.y, center.z * depthScale);
  uvs.push(0.5, 0.5);

  for (let side = 0; side < radialSegments; side += 1) {
    indices.push(startCenter, side, side + 1);
    const endRing = tubularSegments * ringSize;
    indices.push(endCenter, endRing + side + 1, endRing + side);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

function sampleProfile(profile: RadiusProfile, t: number): number {
  if (profile.length === 1) return profile[0];
  const scaled = THREE.MathUtils.clamp(t, 0, 1) * (profile.length - 1);
  const lower = Math.floor(scaled);
  const upper = Math.min(profile.length - 1, lower + 1);
  return THREE.MathUtils.lerp(profile[lower], profile[upper], scaled - lower);
}

function ellipsoidFrontZ(x: number, y: number, ellipsoid: Ellipsoid): number {
  const normalized =
    (x * x) / (ellipsoid.rx * ellipsoid.rx) +
    (y * y) / (ellipsoid.ry * ellipsoid.ry);
  return ellipsoid.rz * Math.sqrt(Math.max(0.025, 1 - normalized));
}

function mapShapeToEllipsoid(
  shape: THREE.Shape,
  ellipsoid: Ellipsoid,
  offset: number,
): THREE.BufferGeometry {
  const geometry = new THREE.ShapeGeometry(shape, 20);
  const attribute = geometry.getAttribute("position");
  for (let index = 0; index < attribute.count; index += 1) {
    const x = attribute.getX(index);
    const y = attribute.getY(index);
    attribute.setZ(index, ellipsoidFrontZ(x, y, ellipsoid) + offset);
  }
  attribute.needsUpdate = true;
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

function surfaceCurve(
  points: readonly THREE.Vector3[],
  ellipsoid: Ellipsoid,
  offset: number,
): THREE.Vector3[] {
  return points.map((point) =>
    v3(point.x, point.y, ellipsoidFrontZ(point.x, point.y, ellipsoid) + offset),
  );
}

function makeBibShape(): THREE.Shape {
  const shape = new THREE.Shape();
  shape.moveTo(-0.38, 0.34);
  shape.bezierCurveTo(-0.2, 0.42, 0.19, 0.43, 0.42, 0.31);
  shape.lineTo(0.48, -0.42);
  shape.bezierCurveTo(0.23, -0.53, -0.21, -0.52, -0.43, -0.37);
  shape.closePath();
  return shape;
}

function makeLeftEyeWhiteShape(): THREE.Shape {
  const shape = new THREE.Shape();
  shape.moveTo(-0.76, 0.24);
  shape.bezierCurveTo(-0.64, 0.35, -0.31, 0.35, -0.11, 0.18);
  shape.bezierCurveTo(-0.23, 0.01, -0.58, -0.015, -0.74, 0.09);
  shape.bezierCurveTo(-0.79, 0.13, -0.79, 0.2, -0.76, 0.24);
  shape.closePath();
  return shape;
}

function makeRightEyeWhiteShape(): THREE.Shape {
  const shape = new THREE.Shape();
  shape.moveTo(-0.04, 0.21);
  shape.bezierCurveTo(0.16, 0.36, 0.55, 0.34, 0.76, 0.12);
  shape.bezierCurveTo(0.7, -0.055, 0.27, -0.08, 0.02, 0.03);
  shape.bezierCurveTo(-0.03, 0.08, -0.06, 0.15, -0.04, 0.21);
  shape.closePath();
  return shape;
}

type MeshAdder = (
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  name: string,
  shadows?: boolean,
) => THREE.Mesh;

function createOpenHand(options: {
  parent: THREE.Object3D;
  addMesh: MeshAdder;
  cream: THREE.Material;
  detail: THREE.Material;
  name: string;
  position: THREE.Vector3;
  rotation: number;
  handedness: -1 | 1;
}): THREE.Group {
  const { parent, addMesh, cream, detail, name, position, rotation, handedness } = options;
  const hand = new THREE.Group();
  hand.name = name;
  hand.position.copy(position);
  hand.rotation.z = rotation;
  parent.add(hand);

  addMesh(
    hand,
    makeSoftFormGeometry(
      { rx: 0.25, ry: 0.29, rz: 0.16 },
      (point, unit) => {
        point.x *= 1 + Math.max(0, -unit.y) * 0.08;
        point.y -= Math.max(0, -unit.y) * 0.025;
      },
      24,
      16,
    ),
    cream,
    `${name}-palm`,
  );

  const mirror = (x: number) => x * handedness;
  const fingers = [
    {
      id: "outer",
      points: [v3(mirror(-0.17), 0.17, 0.02), v3(mirror(-0.26), 0.43, 0.04), v3(mirror(-0.22), 0.59, 0.02)],
      radii: [0.105, 0.095, 0.07],
    },
    {
      id: "middle",
      points: [v3(mirror(-0.02), 0.2, 0.035), v3(mirror(-0.05), 0.5, 0.055), v3(mirror(0), 0.68, 0.025)],
      radii: [0.108, 0.097, 0.072],
    },
    {
      id: "inner",
      points: [v3(mirror(0.13), 0.17, 0.02), v3(mirror(0.2), 0.42, 0.04), v3(mirror(0.2), 0.57, 0.01)],
      radii: [0.104, 0.091, 0.068],
    },
    {
      id: "thumb",
      points: [v3(mirror(0.18), 0.04, 0.02), v3(mirror(0.34), 0.13, 0.035), v3(mirror(0.4), 0.29, 0)],
      radii: [0.12, 0.1, 0.074],
    },
  ] as const;

  fingers.forEach((finger) => {
    addMesh(
      hand,
      makeVariableTubeGeometry(finger.points, finger.radii, 18, 10, 0.92),
      cream,
      `${name}-${finger.id}-digit`,
    );
  });

  const creaseSpecs = [
    [mirror(-0.17), 0.25, -0.1],
    [mirror(-0.02), 0.29, -0.02],
    [mirror(0.13), 0.25, 0.08],
  ] as const;
  creaseSpecs.forEach(([x, y, angle], index) => {
    const creaseGeometry = new THREE.TorusGeometry(0.075, 0.014, 5, 12, Math.PI * 0.72);
    const crease = addMesh(hand, creaseGeometry, detail, `${name}-finger-crease-${index + 1}`, false);
    crease.position.set(x, y, 0.148);
    crease.rotation.z = angle + Math.PI * 0.1;
    crease.scale.y = 0.52;
  });

  return hand;
}

function createShoe(options: {
  parent: THREE.Object3D;
  addMesh: MeshAdder;
  rememberGeometry: <T extends THREE.BufferGeometry>(geometry: T) => T;
  cream: THREE.Material;
  creamShadow: THREE.Material;
  detail: THREE.Material;
  name: string;
  position: THREE.Vector3;
  rotation: number;
  scale: THREE.Vector3;
}): THREE.Group {
  const {
    parent,
    addMesh,
    rememberGeometry,
    cream,
    creamShadow,
    detail,
    name,
    position,
    rotation,
    scale,
  } = options;
  const shoe = new THREE.Group();
  shoe.name = name;
  shoe.position.copy(position);
  shoe.rotation.z = rotation;
  shoe.scale.copy(scale);
  parent.add(shoe);

  const upper = addMesh(
    shoe,
    makeVariableTubeGeometry(
      [v3(0, 0.48, -0.19), v3(-0.06, 0.2, -0.12), v3(0, -0.03, -0.02)],
      [0.36, 0.45, 0.48],
      22,
      13,
      0.84,
    ),
    cream,
    `${name}-sculpted-upper`,
  );
  upper.rotation.x = -0.1;
  upper.position.z = -0.22;

  const soleShape = makeSoleShape();
  const soleGeometry = new THREE.ExtrudeGeometry(soleShape, {
    depth: 0.18,
    steps: 1,
    curveSegments: 24,
    bevelEnabled: true,
    bevelSegments: 4,
    bevelSize: 0.055,
    bevelThickness: 0.045,
  });
  soleGeometry.translate(0, 0, -0.08);
  const sole = addMesh(shoe, soleGeometry, creamShadow, `${name}-beveled-sole`);
  sole.renderOrder = 4;

  const insetGeometry = new THREE.ShapeGeometry(soleShape, 24);
  insetGeometry.scale(0.81, 0.84, 1);
  insetGeometry.translate(0, -0.015, 0.16);
  const inset = addMesh(shoe, insetGeometry, cream, `${name}-sole-inset`, false);
  inset.renderOrder = 5;

  const rimPoints = soleShape
    .getSpacedPoints(42)
    .map((point) => v3(point.x * 0.91, point.y * 0.93, 0.177));
  const rimCurve = new THREE.CatmullRomCurve3(rimPoints, true, "centripetal");
  const rim = addMesh(
    shoe,
    new THREE.TubeGeometry(rimCurve, 54, 0.024, 6, true),
    detail,
    `${name}-sole-rim`,
    false,
  );
  rim.renderOrder = 6;

  const treadGeometry = rememberGeometry(new THREE.BoxGeometry(1, 0.035, 0.028));
  const treadRows = [
    { y: 0.47, width: 0.43, x: -0.02 },
    { y: 0.29, width: 0.62, x: -0.03 },
    { y: 0.1, width: 0.69, x: 0 },
    { y: -0.11, width: 0.67, x: 0.01 },
    { y: -0.32, width: 0.58, x: 0.02 },
    { y: -0.51, width: 0.4, x: 0.01 },
  ];
  treadRows.forEach(({ y, width, x }, index) => {
    const tread = new THREE.Mesh(treadGeometry, detail);
    tread.name = `${name}-tread-${index + 1}`;
    tread.position.set(x, y, 0.194);
    tread.rotation.z = -0.25;
    tread.scale.x = width;
    tread.castShadow = false;
    tread.renderOrder = 7;
    shoe.add(tread);
  });

  const centerGrooveGeometry = rememberGeometry(new THREE.BoxGeometry(0.028, 0.78, 0.027));
  const centerGroove = new THREE.Mesh(centerGrooveGeometry, detail);
  centerGroove.name = `${name}-center-groove`;
  centerGroove.position.set(-0.015, 0, 0.194);
  centerGroove.rotation.z = 0.12;
  centerGroove.castShadow = false;
  centerGroove.renderOrder = 7;
  shoe.add(centerGroove);

  return shoe;
}

function makeSoleShape(): THREE.Shape {
  const shape = new THREE.Shape();
  shape.moveTo(-0.18, 0.73);
  shape.bezierCurveTo(-0.42, 0.68, -0.53, 0.39, -0.51, 0.06);
  shape.bezierCurveTo(-0.5, -0.38, -0.38, -0.7, -0.09, -0.76);
  shape.bezierCurveTo(0.25, -0.79, 0.47, -0.59, 0.51, -0.2);
  shape.bezierCurveTo(0.55, 0.16, 0.47, 0.55, 0.22, 0.69);
  shape.bezierCurveTo(0.1, 0.76, -0.04, 0.77, -0.18, 0.73);
  shape.closePath();
  return shape;
}

function createBeanie(options: {
  parent: THREE.Object3D;
  addMesh: MeshAdder;
  rememberGeometry: <T extends THREE.BufferGeometry>(geometry: T) => T;
  cream: THREE.Material;
  creamShadow: THREE.Material;
  detail: THREE.Material;
}): void {
  const { parent, addMesh, rememberGeometry, cream, creamShadow, detail } = options;

  const crown = addMesh(
    parent,
    makeVariableTubeGeometry(
      [
        v3(-0.48, 0.54, -0.2),
        v3(-0.45, 0.91, -0.18),
        v3(-0.15, 1.18, -0.16),
        v3(0.36, 1.31, -0.14),
        v3(0.76, 1.18, -0.11),
        v3(0.96, 0.8, -0.04),
      ],
      [0.43, 0.48, 0.48, 0.43, 0.34, 0.18],
      44,
      17,
      0.9,
    ),
    cream,
    "slouched-beanie-crown",
  );
  crown.renderOrder = 0;

  const crownUnderfold = addMesh(
    parent,
    makeVariableTubeGeometry(
      [v3(0.48, 1.18, 0.16), v3(0.76, 1.04, 0.22), v3(0.9, 0.81, 0.27)],
      [0.15, 0.13, 0.08],
      20,
      10,
      0.84,
    ),
    creamShadow,
    "beanie-slouch-underfold",
  );
  crownUnderfold.castShadow = false;

  const cuffBase = addMesh(
    parent,
    makeVariableTubeGeometry(
      [v3(-0.63, 0.51, 0.22), v3(-0.04, 0.64, 0.31), v3(0.55, 0.6, 0.32), v3(0.94, 0.43, 0.23)],
      [0.2, 0.25, 0.24, 0.17],
      34,
      13,
      0.78,
    ),
    creamShadow,
    "beanie-ribbed-cuff-base",
  );
  cuffBase.renderOrder = 4;

  const ribGeometry = rememberGeometry(new THREE.CapsuleGeometry(0.125, 0.27, 7, 12));
  const ribPositions = [
    [-0.56, 0.56, -0.19],
    [-0.36, 0.62, -0.14],
    [-0.15, 0.66, -0.08],
    [0.07, 0.66, -0.015],
    [0.29, 0.64, 0.055],
    [0.5, 0.6, 0.12],
    [0.69, 0.54, 0.19],
    [0.85, 0.47, 0.25],
  ] as const;
  ribPositions.forEach(([x, y, angle], index) => {
    const rib = new THREE.Mesh(ribGeometry, cream);
    rib.name = `beanie-cuff-rib-${index + 1}`;
    rib.position.set(x, y - 0.045, 0.63);
    rib.rotation.z = angle;
    rib.scale.z = 0.68;
    rib.castShadow = true;
    rib.receiveShadow = true;
    rib.renderOrder = 5;
    parent.add(rib);
  });

  const lowerCuffCurve = [
    v3(-0.68, 0.33, 0.68),
    v3(-0.24, 0.42, 0.72),
    v3(0.29, 0.41, 0.73),
    v3(0.78, 0.28, 0.68),
    v3(0.94, 0.23, 0.6),
  ];
  const lowerCuff = addMesh(
    parent,
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(lowerCuffCurve, false, "centripetal"),
      32,
      0.027,
      7,
      false,
    ),
    detail,
    "beanie-cuff-lower-seam",
    false,
  );
  lowerCuff.renderOrder = 7;

  const crownSeams = [
    [v3(-0.24, 0.73, 0.38), v3(-0.21, 1.02, 0.34), v3(-0.06, 1.21, 0.28)],
    [v3(0.15, 0.78, 0.41), v3(0.25, 1.08, 0.36), v3(0.43, 1.24, 0.25)],
    [v3(0.52, 0.75, 0.38), v3(0.66, 0.98, 0.34), v3(0.73, 1.14, 0.23)],
  ];
  crownSeams.forEach((points, index) => {
    const seam = addMesh(
      parent,
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(points, false, "centripetal"),
        18,
        0.021,
        6,
        false,
      ),
      detail,
      `beanie-crown-seam-${index + 1}`,
      false,
    );
    seam.renderOrder = 6;
  });
}
