import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  Camera,
  Dices,
  Download,
  FlipHorizontal2,
  Plus,
  RotateCcw,
} from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '../store/AppContext';

type RenderPass = 'clay' | 'depth' | 'normal' | 'openpose';
type Archetype = 'feminine' | 'neutral' | 'athletic' | 'runway' | 'anime';

interface JointPose {
  torsoX: number;
  torsoY: number;
  torsoZ: number;
  headX: number;
  headY: number;
  headZ: number;
  lShoulderX: number;
  lShoulderZ: number;
  lElbowX: number;
  rShoulderX: number;
  rShoulderZ: number;
  rElbowX: number;
  lHipX: number;
  lHipZ: number;
  lKneeX: number;
  rHipX: number;
  rHipZ: number;
  rKneeX: number;
  pelvisYOffset: number;
}

const NEUTRAL_POSE: JointPose = {
  torsoX: 0, torsoY: 0, torsoZ: 0,
  headX: 0, headY: 0, headZ: 0,
  lShoulderX: 0, lShoulderZ: 0.14, lElbowX: -0.1,
  rShoulderX: 0, rShoulderZ: -0.14, rElbowX: -0.1,
  lHipX: 0, lHipZ: 0.04, lKneeX: 0,
  rHipX: 0, rHipZ: -0.04, rKneeX: 0,
  pelvisYOffset: 0,
};

const POSE_PRESETS: { id: string; label: string; pose: JointPose }[] = [
  { id: 'apose', label: '标准 A-Pose', pose: { ...NEUTRAL_POSE, lShoulderZ: 0.32, rShoulderZ: -0.32, lHipZ: 0.08, rHipZ: -0.08 } },
  {
    id: 'contrapposto',
    label: '时尚重心站姿',
    pose: {
      torsoX: -0.05, torsoY: -0.18, torsoZ: 0.08,
      headX: 0.04, headY: 0.24, headZ: -0.06,
      lShoulderX: 0.08, lShoulderZ: 0.55, lElbowX: -1.35,
      rShoulderX: -0.05, rShoulderZ: -0.18, rElbowX: -0.35,
      lHipX: -0.12, lHipZ: 0.06, lKneeX: 0.28,
      rHipX: 0.04, rHipZ: -0.12, rKneeX: 0.05,
      pelvisYOffset: -0.02,
    },
  },
  {
    id: 'lookback',
    label: '回眸一笑',
    pose: {
      torsoX: 0.08, torsoY: -0.52, torsoZ: 0.04,
      headX: -0.06, headY: 0.92, headZ: -0.05,
      lShoulderX: -0.3, lShoulderZ: 0.28, lElbowX: -0.7,
      rShoulderX: 0.15, rShoulderZ: -0.22, rElbowX: -0.45,
      lHipX: -0.15, lHipZ: 0.08, lKneeX: 0.2,
      rHipX: 0.12, rHipZ: -0.05, rKneeX: 0.1,
      pelvisYOffset: -0.01,
    },
  },
  {
    id: 'sit',
    label: '优雅坐姿',
    pose: {
      torsoX: 0.06, torsoY: 0.12, torsoZ: 0.02,
      headX: -0.04, headY: -0.18, headZ: 0.05,
      lShoulderX: -0.5, lShoulderZ: 0.2, lElbowX: -0.85,
      rShoulderX: -0.3, rShoulderZ: -0.25, rElbowX: -1.1,
      lHipX: -1.48, lHipZ: 0.12, lKneeX: 1.52,
      rHipX: -1.35, rHipZ: -0.08, rKneeX: 1.38,
      pelvisYOffset: -0.42,
    },
  },
  {
    id: 'walk',
    label: '街拍迈步',
    pose: {
      torsoX: 0.1, torsoY: 0.2, torsoZ: -0.03,
      headX: -0.05, headY: -0.18, headZ: 0,
      lShoulderX: -0.45, lShoulderZ: 0.15, lElbowX: -0.55,
      rShoulderX: 0.42, rShoulderZ: -0.15, rElbowX: -0.4,
      lHipX: 0.38, lHipZ: 0.03, lKneeX: 0.18,
      rHipX: -0.46, rHipZ: -0.03, rKneeX: 0.32,
      pelvisYOffset: -0.03,
    },
  },
  {
    id: 'wave',
    label: '挥手招呼',
    pose: {
      torsoX: -0.04, torsoY: 0.14, torsoZ: -0.06,
      headX: -0.08, headY: -0.1, headZ: 0.08,
      lShoulderX: -2.4, lShoulderZ: 0.55, lElbowX: -0.75,
      rShoulderX: 0.1, rShoulderZ: -0.2, rElbowX: -0.4,
      lHipX: -0.06, lHipZ: 0.1, lKneeX: 0.1,
      rHipX: 0.04, rHipZ: -0.08, rKneeX: 0.04,
      pelvisYOffset: 0,
    },
  },
  {
    id: 'action',
    label: '跃动奔跑',
    pose: {
      torsoX: 0.34, torsoY: -0.32, torsoZ: -0.08,
      headX: -0.24, headY: 0.28, headZ: 0.05,
      lShoulderX: -0.95, lShoulderZ: 0.28, lElbowX: -1.45,
      rShoulderX: 0.78, rShoulderZ: -0.28, rElbowX: -1.35,
      lHipX: 0.65, lHipZ: 0.05, lKneeX: 0.95,
      rHipX: -0.92, rHipZ: -0.05, rKneeX: 0.72,
      pelvisYOffset: -0.08,
    },
  },
  {
    id: 'stretch',
    label: '双臂伸展',
    pose: {
      torsoX: -0.16, torsoY: 0, torsoZ: 0.02,
      headX: -0.2, headY: 0, headZ: 0,
      lShoulderX: -2.65, lShoulderZ: 0.35, lElbowX: -0.25,
      rShoulderX: -2.65, rShoulderZ: -0.35, rElbowX: -0.25,
      lHipX: 0.04, lHipZ: 0.1, lKneeX: 0.04,
      rHipX: -0.06, rHipZ: -0.08, rKneeX: 0.12,
      pelvisYOffset: 0,
    },
  },
  {
    id: 'kneel',
    label: '单膝跪地',
    pose: {
      torsoX: 0.16, torsoY: 0.15, torsoZ: 0,
      headX: -0.15, headY: -0.15, headZ: 0,
      lShoulderX: -0.65, lShoulderZ: 0.16, lElbowX: -0.65,
      rShoulderX: 0.1, rShoulderZ: -0.22, rElbowX: -0.45,
      lHipX: -1.42, lHipZ: 0.12, lKneeX: 1.5,
      rHipX: 0.18, rHipZ: -0.05, rKneeX: 1.68,
      pelvisYOffset: -0.38,
    },
  },
  {
    id: 'think',
    label: '托腮思考',
    pose: {
      torsoX: 0.05, torsoY: -0.14, torsoZ: 0.04,
      headX: 0.1, headY: 0.2, headZ: -0.08,
      lShoulderX: -1.15, lShoulderZ: 0.2, lElbowX: -1.75,
      rShoulderX: -0.45, rShoulderZ: -0.22, rElbowX: -1.45,
      lHipX: -0.06, lHipZ: 0.06, lKneeX: 0.12,
      rHipX: 0.02, rHipZ: -0.08, rKneeX: 0.04,
      pelvisYOffset: 0,
    },
  },
];

const ARCHETYPES: Record<Archetype, { label: string; shoulder: number; waist: number; hip: number; headScale: number; limb: number; legLen: number }> = {
  feminine: { label: '纤细女性', shoulder: 0.88, waist: 0.72, hip: 1.06, headScale: 0.96, limb: 0.86, legLen: 1.02 },
  neutral: { label: '标准素体', shoulder: 1.0, waist: 0.86, hip: 0.98, headScale: 1.0, limb: 0.96, legLen: 1.0 },
  athletic: { label: '健美运动', shoulder: 1.18, waist: 0.92, hip: 1.02, headScale: 0.98, limb: 1.14, legLen: 1.02 },
  runway: { label: '高挑模特', shoulder: 0.94, waist: 0.74, hip: 0.96, headScale: 0.86, limb: 0.88, legLen: 1.16 },
  anime: { label: '二次元比例', shoulder: 0.82, waist: 0.68, hip: 0.92, headScale: 1.24, limb: 0.82, legLen: 1.04 },
};

const CAMERA_PRESETS = [
  { id: 'front', label: '正面', yaw: 0, pitch: 0.06 },
  { id: 'diag', label: '斜前 3/4', yaw: 0.58, pitch: 0.12 },
  { id: 'side', label: '侧面', yaw: Math.PI / 2, pitch: 0.05 },
  { id: 'back', label: '背面', yaw: Math.PI, pitch: 0.08 },
  { id: 'high', label: '俯视', yaw: 0.35, pitch: 0.78 },
  { id: 'low', label: '低仰拍', yaw: -0.35, pitch: -0.38 },
];

const LENS_TO_FOV: Record<number, number> = {
  24: 64,
  35: 48,
  50: 36,
  85: 22,
  135: 15,
};

interface RigRefs {
  root: THREE.Group;
  pelvis: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  lShoulder: THREE.Group;
  lElbow: THREE.Group;
  rShoulder: THREE.Group;
  rElbow: THREE.Group;
  lHip: THREE.Group;
  lKnee: THREE.Group;
  rHip: THREE.Group;
  rKnee: THREE.Group;
  bodyMeshes: THREE.Mesh[];
  boneLines: THREE.LineSegments;
  jointSpheres: THREE.Mesh[];
  jointNodes: Record<string, THREE.Object3D>;
}

const OPENPOSE_EDGES: [string, string, number][] = [
  ['nose', 'neck', 0xff2266],
  ['neck', 'rShoulder', 0xff7700],
  ['rShoulder', 'rElbow', 0xffbb00],
  ['rElbow', 'rWrist', 0xeeff00],
  ['neck', 'lShoulder', 0x66ff00],
  ['lShoulder', 'lElbow', 0x00ff66],
  ['lElbow', 'lWrist', 0x00ffbb],
  ['neck', 'rHip', 0x00bbff],
  ['rHip', 'rKnee', 0x0066ff],
  ['rKnee', 'rAnkle', 0x2200ff],
  ['neck', 'lHip', 0x8800ff],
  ['lHip', 'lKnee', 0xdd00ff],
  ['lKnee', 'lAnkle', 0xff0099],
  ['nose', 'rEye', 0xff33aa],
  ['nose', 'lEye', 0xaa33ff],
];

function buildMannequinRig(archKey: Archetype): RigRefs {
  const a = ARCHETYPES[archKey];
  const root = new THREE.Group();
  const bodyMeshes: THREE.Mesh[] = [];
  const clayMat = new THREE.MeshStandardMaterial({
    color: 0xe6dcd0,
    roughness: 0.62,
    metalness: 0.04,
  });
  const jointMat = new THREE.MeshStandardMaterial({
    color: 0xc24228,
    roughness: 0.48,
    metalness: 0.1,
  });

  const reg = (geo: THREE.BufferGeometry, mat = clayMat) => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    m.receiveShadow = true;
    bodyMeshes.push(m);
    return m;
  };

  // Pelvis
  const pelvis = new THREE.Group();
  pelvis.position.y = 0.96 * a.legLen;
  root.add(pelvis);

  const pelvisMesh = reg(new THREE.CapsuleGeometry(0.115 * a.hip, 0.1, 10, 18));
  pelvisMesh.scale.set(1.18, 0.9, 0.78);
  pelvisMesh.rotation.z = Math.PI / 2;
  pelvis.add(pelvisMesh);

  // Torso
  const torso = new THREE.Group();
  torso.position.y = 0.08;
  pelvis.add(torso);

  const waistMesh = reg(new THREE.CylinderGeometry(0.115 * a.waist, 0.125 * a.hip, 0.22, 18));
  waistMesh.position.y = 0.11;
  waistMesh.scale.set(1.12, 1, 0.78);
  torso.add(waistMesh);

  const chestMesh = reg(new THREE.CylinderGeometry(0.145 * a.shoulder, 0.115 * a.waist, 0.26, 20));
  chestMesh.position.y = 0.34;
  chestMesh.scale.set(1.16, 1, 0.8);
  torso.add(chestMesh);

  const neckPos = new THREE.Object3D();
  neckPos.position.set(0, 0.49, 0);
  torso.add(neckPos);

  const neckMesh = reg(new THREE.CylinderGeometry(0.048, 0.058, 0.1, 14));
  neckMesh.position.y = 0.04;
  neckPos.add(neckMesh);

  // Head
  const head = new THREE.Group();
  head.position.set(0, 0.1, 0);
  neckPos.add(head);

  const headMesh = reg(new THREE.SphereGeometry(0.112 * a.headScale, 24, 24));
  headMesh.scale.set(0.86, 1.08, 0.96);
  headMesh.position.y = 0.115 * a.headScale;
  head.add(headMesh);

  // Subtle face orientation cross (clay guide)
  const crossMat = new THREE.MeshStandardMaterial({ color: 0xb0a496, roughness: 0.7 });
  const nose = reg(new THREE.ConeGeometry(0.015 * a.headScale, 0.042 * a.headScale, 8), crossMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 0.1 * a.headScale, 0.105 * a.headScale);
  head.add(nose);

  const noseNode = new THREE.Object3D();
  noseNode.position.set(0, 0.11 * a.headScale, 0.108 * a.headScale);
  head.add(noseNode);
  const lEyeNode = new THREE.Object3D();
  lEyeNode.position.set(0.036 * a.headScale, 0.135 * a.headScale, 0.095 * a.headScale);
  head.add(lEyeNode);
  const rEyeNode = new THREE.Object3D();
  rEyeNode.position.set(-0.036 * a.headScale, 0.135 * a.headScale, 0.095 * a.headScale);
  head.add(rEyeNode);

  // Helper limb builder
  const makeLimb = (
    parent: THREE.Object3D,
    jointPos: [number, number, number],
    len: number,
    rTop: number,
    rBot: number,
    hasHandOrFoot: 'hand' | 'foot',
  ) => {
    const g = new THREE.Group();
    g.position.set(...jointPos);
    parent.add(g);

    const ball = reg(new THREE.SphereGeometry(rTop * 1.05, 16, 16), jointMat);
    g.add(ball);

    const cyl = reg(new THREE.CylinderGeometry(rTop, rBot, len, 16));
    cyl.position.y = -len / 2;
    g.add(cyl);

    const endNode = new THREE.Object3D();
    endNode.position.y = -len;
    g.add(endNode);

    if (hasHandOrFoot === 'hand') {
      const hand = reg(new THREE.BoxGeometry(0.046 * a.limb, 0.09, 0.025 * a.limb));
      hand.position.y = -0.045;
      endNode.add(hand);
    } else {
      const foot = reg(new THREE.BoxGeometry(0.072 * a.limb, 0.045, 0.18));
      foot.position.set(0, -0.022, 0.055);
      endNode.add(foot);
    }
    return { group: g, endNode };
  };

  // Arms
  const shY = 0.43;
  const shX = 0.188 * a.shoulder;
  const lSh = makeLimb(torso, [shX, shY, 0], 0.27, 0.046 * a.limb, 0.038 * a.limb, 'hand');
  const rSh = makeLimb(torso, [-shX, shY, 0], 0.27, 0.046 * a.limb, 0.038 * a.limb, 'hand');
  // Remove dummy hand from upper arm end and attach forearm
  lSh.endNode.clear();
  rSh.endNode.clear();
  const lEl = makeLimb(lSh.endNode, [0, 0, 0], 0.25, 0.037 * a.limb, 0.029 * a.limb, 'hand');
  const rEl = makeLimb(rSh.endNode, [0, 0, 0], 0.25, 0.037 * a.limb, 0.029 * a.limb, 'hand');

  // Legs
  const hipX = 0.095 * a.hip;
  const thighLen = 0.43 * a.legLen;
  const shinLen = 0.43 * a.legLen;
  const lHip = makeLimb(pelvis, [hipX, -0.02, 0], thighLen, 0.072 * a.limb, 0.052 * a.limb, 'foot');
  const rHip = makeLimb(pelvis, [-hipX, -0.02, 0], thighLen, 0.072 * a.limb, 0.052 * a.limb, 'foot');
  lHip.endNode.clear();
  rHip.endNode.clear();
  const lKnee = makeLimb(lHip.endNode, [0, 0, 0], shinLen, 0.05 * a.limb, 0.035 * a.limb, 'foot');
  const rKnee = makeLimb(rHip.endNode, [0, 0, 0], shinLen, 0.05 * a.limb, 0.035 * a.limb, 'foot');

  const jointNodes: Record<string, THREE.Object3D> = {
    nose: noseNode,
    lEye: lEyeNode,
    rEye: rEyeNode,
    neck: neckPos,
    lShoulder: lSh.group,
    lElbow: lEl.group,
    lWrist: lEl.endNode,
    rShoulder: rSh.group,
    rElbow: rEl.group,
    rWrist: rEl.endNode,
    lHip: lHip.group,
    lKnee: lKnee.group,
    lAnkle: lKnee.endNode,
    rHip: rHip.group,
    rKnee: rKnee.group,
    rAnkle: rKnee.endNode,
  };

  // OpenPose skeleton overlay (lines + bright keypoint spheres)
  const linePositions = new Float32Array(OPENPOSE_EDGES.length * 2 * 3);
  const lineColors = new Float32Array(OPENPOSE_EDGES.length * 2 * 3);
  const tmpColor = new THREE.Color();
  OPENPOSE_EDGES.forEach(([, , hex], i) => {
    tmpColor.setHex(hex);
    for (let k = 0; k < 2; k++) {
      lineColors[(i * 2 + k) * 3] = tmpColor.r;
      lineColors[(i * 2 + k) * 3 + 1] = tmpColor.g;
      lineColors[(i * 2 + k) * 3 + 2] = tmpColor.b;
    }
  });
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
  lineGeo.setAttribute('color', new THREE.BufferAttribute(lineColors, 3));
  const lineMat = new THREE.LineBasicMaterial({ vertexColors: true, linewidth: 3, depthTest: false });
  const boneLines = new THREE.LineSegments(lineGeo, lineMat);
  boneLines.visible = false;
  boneLines.renderOrder = 10;

  const jointSpheres: THREE.Mesh[] = [];
  const kpMat = new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false });
  for (let i = 0; i < Object.keys(jointNodes).length; i++) {
    const sp = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 12), kpMat);
    sp.visible = false;
    sp.renderOrder = 11;
    jointSpheres.push(sp);
  }

  return {
    root,
    pelvis,
    torso,
    head,
    lShoulder: lSh.group,
    lElbow: lEl.group,
    rShoulder: rSh.group,
    rElbow: rEl.group,
    lHip: lHip.group,
    lKnee: lKnee.group,
    rHip: rHip.group,
    rKnee: rKnee.group,
    bodyMeshes,
    boneLines,
    jointSpheres,
    jointNodes,
  };
}

export function Mannequin3DView() {
  const { setCustomPose, navigate } = useApp();
  const mountRef = useRef<HTMLDivElement>(null);

  const [renderPass, setRenderPass] = useState<RenderPass>('clay');
  const [archetype, setArchetype] = useState<Archetype>('feminine');
  const [pose, setPoseState] = useState<JointPose>(POSE_PRESETS[1].pose);
  const [activePresetLabel, setActivePresetLabel] = useState(POSE_PRESETS[1].label);
  const [lensMm, setLensMm] = useState(50);
  const [lightAngle, setLightAngle] = useState(38);
  const [camLabel, setCamLabel] = useState('斜前 3/4');

  const sceneRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    dirLight: THREE.DirectionalLight;
    grid: THREE.GridHelper;
    rig: RigRefs;
    yaw: number;
    pitch: number;
    distance: number;
    targetY: number;
    depthMat: THREE.ShaderMaterial;
    normalMat: THREE.MeshNormalMaterial;
    clayMats: Map<THREE.Mesh, THREE.Material>;
  } | null>(null);

  const updateCameraPos = () => {
    const s = sceneRef.current;
    if (!s) return;
    const { camera, yaw, pitch, distance, targetY } = s;
    const cx = distance * Math.sin(yaw) * Math.cos(pitch);
    const cy = targetY + distance * Math.sin(pitch);
    const cz = distance * Math.cos(yaw) * Math.cos(pitch);
    camera.position.set(cx, cy, cz);
    camera.lookAt(0, targetY, 0);
  };

  const applyPoseToRig = (rig: RigRefs, p: JointPose, archKey: Archetype) => {
    const legLen = ARCHETYPES[archKey].legLen;
    rig.pelvis.position.y = 0.96 * legLen + p.pelvisYOffset;
    rig.torso.rotation.set(p.torsoX, p.torsoY, p.torsoZ);
    rig.head.rotation.set(p.headX, p.headY, p.headZ);
    rig.lShoulder.rotation.set(p.lShoulderX, 0, p.lShoulderZ);
    rig.lElbow.rotation.set(p.lElbowX, 0, 0);
    rig.rShoulder.rotation.set(p.rShoulderX, 0, p.rShoulderZ);
    rig.rElbow.rotation.set(p.rElbowX, 0, 0);
    rig.lHip.rotation.set(p.lHipX, 0, p.lHipZ);
    rig.lKnee.rotation.set(p.lKneeX, 0, 0);
    rig.rHip.rotation.set(p.rHipX, 0, p.rHipZ);
    rig.rKnee.rotation.set(p.rKneeX, 0, 0);
  };

  const syncOpenPoseOverlay = (rig: RigRefs) => {
    rig.root.updateMatrixWorld(true);
    const posAttr = rig.boneLines.geometry.getAttribute('position') as THREE.BufferAttribute;
    const vA = new THREE.Vector3();
    const vB = new THREE.Vector3();
    OPENPOSE_EDGES.forEach(([a, b], i) => {
      rig.jointNodes[a].getWorldPosition(vA);
      rig.jointNodes[b].getWorldPosition(vB);
      posAttr.setXYZ(i * 2, vA.x, vA.y, vA.z);
      posAttr.setXYZ(i * 2 + 1, vB.x, vB.y, vB.z);
    });
    posAttr.needsUpdate = true;
    const nodeList = Object.values(rig.jointNodes);
    nodeList.forEach((node, idx) => {
      const sp = rig.jointSpheres[idx];
      if (!sp) return;
      node.getWorldPosition(vA);
      sp.position.copy(vA);
    });
  };

  // Init Three.js scene
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf2ede4);

    const w = el.clientWidth || 640;
    const h = el.clientHeight || 560;
    const camera = new THREE.PerspectiveCamera(36, w / h, 0.2, 20);

    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h);
    renderer.shadowMap.enabled = true;
    el.innerHTML = '';
    el.appendChild(renderer.domElement);

    const hemi = new THREE.HemisphereLight(0xfffaf2, 0x8f8578, 1.05);
    scene.add(hemi);

    const dirLight = new THREE.DirectionalLight(0xfff6e8, 1.45);
    dirLight.position.set(2.4, 3.6, 2.8);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(1024, 1024);
    scene.add(dirLight);

    const rimLight = new THREE.DirectionalLight(0x9bc7d4, 0.48);
    rimLight.position.set(-2.5, 2.0, -2.5);
    scene.add(rimLight);

    const grid = new THREE.GridHelper(6, 16, 0xc8beb0, 0xe0d7ca);
    scene.add(grid);

    const shadowPlane = new THREE.Mesh(
      new THREE.CircleGeometry(2.6, 36),
      new THREE.ShadowMaterial({ opacity: 0.14 }),
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.002;
    shadowPlane.receiveShadow = true;
    scene.add(shadowPlane);

    const depthMat = new THREE.ShaderMaterial({
      uniforms: { nearD: { value: 1.5 }, farD: { value: 5.5 } },
      vertexShader: `
        varying float vDepth;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vDepth = -mv.z;
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform float nearD;
        uniform float farD;
        varying float vDepth;
        void main() {
          float g = clamp(1.0 - (vDepth - nearD) / (farD - nearD), 0.05, 1.0);
          gl_FragColor = vec4(vec3(g), 1.0);
        }
      `,
    });
    const normalMat = new THREE.MeshNormalMaterial();

    const rig = buildMannequinRig(archetype);
    scene.add(rig.root);
    scene.add(rig.boneLines);
    rig.jointSpheres.forEach((sp) => scene.add(sp));

    const clayMats = new Map<THREE.Mesh, THREE.Material>();
    rig.bodyMeshes.forEach((m) => clayMats.set(m, m.material as THREE.Material));

    sceneRef.current = {
      renderer, scene, camera, dirLight, grid, rig,
      yaw: 0.58, pitch: 0.12, distance: 3.3, targetY: 0.96,
      depthMat, normalMat, clayMats,
    };

    applyPoseToRig(rig, pose, archetype);
    syncOpenPoseOverlay(rig);
    updateCameraPos();

    // Drag orbit & wheel zoom
    let dragging = false;
    let lx = 0;
    let ly = 0;
    const dom = renderer.domElement;
    const onDown = (e: PointerEvent) => { dragging = true; lx = e.clientX; ly = e.clientY; dom.setPointerCapture(e.pointerId); };
    const onMove = (e: PointerEvent) => {
      if (!dragging || !sceneRef.current) return;
      const dx = e.clientX - lx;
      const dy = e.clientY - ly;
      lx = e.clientX;
      ly = e.clientY;
      sceneRef.current.yaw -= dx * 0.0085;
      sceneRef.current.pitch = Math.max(-0.58, Math.min(1.15, sceneRef.current.pitch + dy * 0.0065));
      updateCameraPos();
    };
    const onUp = () => { dragging = false; };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (!sceneRef.current) return;
      sceneRef.current.distance = Math.max(1.7, Math.min(7.5, sceneRef.current.distance + e.deltaY * 0.003));
      updateCameraPos();
    };
    dom.addEventListener('pointerdown', onDown);
    dom.addEventListener('pointermove', onMove);
    dom.addEventListener('pointerup', onUp);
    dom.addEventListener('wheel', onWheel, { passive: false });

    const ro = new ResizeObserver(() => {
      const nw = el.clientWidth || 640;
      const nh = el.clientHeight || 560;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    });
    ro.observe(el);

    let rafId = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      dom.removeEventListener('pointerdown', onDown);
      dom.removeEventListener('pointermove', onMove);
      dom.removeEventListener('pointerup', onUp);
      dom.removeEventListener('wheel', onWheel);
      renderer.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Rebuild rig on archetype change
  useEffect(() => {
    const s = sceneRef.current;
    if (!s) return;
    s.scene.remove(s.rig.root);
    s.scene.remove(s.rig.boneLines);
    s.rig.jointSpheres.forEach((sp) => s.scene.remove(sp));

    const rig = buildMannequinRig(archetype);
    s.rig = rig;
    s.clayMats = new Map();
    rig.bodyMeshes.forEach((m) => s.clayMats.set(m, m.material as THREE.Material));
    s.scene.add(rig.root);
    s.scene.add(rig.boneLines);
    rig.jointSpheres.forEach((sp) => s.scene.add(sp));
    applyPoseToRig(rig, pose, archetype);
    syncOpenPoseOverlay(rig);
    applyPass(renderPass);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [archetype]);

  // Apply pose updates
  useEffect(() => {
    const s = sceneRef.current;
    if (!s) return;
    applyPoseToRig(s.rig, pose, archetype);
    syncOpenPoseOverlay(s.rig);
  }, [pose, archetype]);

  const applyPass = (pass: RenderPass) => {
    const s = sceneRef.current;
    if (!s) return;
    if (pass === 'clay') {
      s.scene.background = new THREE.Color(0xf2ede4);
      s.grid.visible = true;
      s.rig.boneLines.visible = false;
      s.rig.jointSpheres.forEach((sp) => { sp.visible = false; });
      s.rig.bodyMeshes.forEach((m) => {
        m.visible = true;
        const orig = s.clayMats.get(m);
        if (orig) m.material = orig;
      });
    } else if (pass === 'depth') {
      s.scene.background = new THREE.Color(0x050505);
      s.grid.visible = false;
      s.rig.boneLines.visible = false;
      s.rig.jointSpheres.forEach((sp) => { sp.visible = false; });
      s.rig.bodyMeshes.forEach((m) => {
        m.visible = true;
        m.material = s.depthMat;
      });
    } else if (pass === 'normal') {
      s.scene.background = new THREE.Color(0x8080ff);
      s.grid.visible = false;
      s.rig.boneLines.visible = false;
      s.rig.jointSpheres.forEach((sp) => { sp.visible = false; });
      s.rig.bodyMeshes.forEach((m) => {
        m.visible = true;
        m.material = s.normalMat;
      });
    } else {
      s.scene.background = new THREE.Color(0x000000);
      s.grid.visible = false;
      s.rig.bodyMeshes.forEach((m) => { m.visible = false; });
      s.rig.boneLines.visible = true;
      s.rig.jointSpheres.forEach((sp) => { sp.visible = true; });
    }
  };

  useEffect(() => {
    applyPass(renderPass);
  }, [renderPass]);

  useEffect(() => {
    const s = sceneRef.current;
    if (!s) return;
    s.camera.fov = LENS_TO_FOV[lensMm] || 36;
    s.camera.updateProjectionMatrix();
    const baseDist = lensMm === 24 ? 1.95 : lensMm === 35 ? 2.6 : lensMm === 50 ? 3.3 : lensMm === 85 ? 5.1 : 7.0;
    s.distance = baseDist;
    s.depthMat.uniforms.nearD.value = Math.max(0.5, baseDist - 1.1);
    s.depthMat.uniforms.farD.value = baseDist + 1.1;
    updateCameraPos();
  }, [lensMm]);

  useEffect(() => {
    const s = sceneRef.current;
    if (!s) return;
    const rad = (lightAngle * Math.PI) / 180;
    s.dirLight.position.set(Math.sin(rad) * 4, 3.6, Math.cos(rad) * 4);
  }, [lightAngle]);

  const setCamPreset = (p: (typeof CAMERA_PRESETS)[number]) => {
    const s = sceneRef.current;
    if (!s) return;
    s.yaw = p.yaw;
    s.pitch = p.pitch;
    setCamLabel(p.label);
    updateCameraPos();
  };

  const mirrorPose = () => {
    setPoseState((p) => ({
      ...p,
      torsoY: -p.torsoY,
      torsoZ: -p.torsoZ,
      headY: -p.headY,
      headZ: -p.headZ,
      lShoulderX: p.rShoulderX,
      lShoulderZ: -p.rShoulderZ,
      lElbowX: p.rElbowX,
      rShoulderX: p.lShoulderX,
      rShoulderZ: -p.lShoulderZ,
      rElbowX: p.lElbowX,
      lHipX: p.rHipX,
      lHipZ: -p.rHipZ,
      lKneeX: p.rKneeX,
      rHipX: p.lHipX,
      rHipZ: -p.lHipZ,
      rKneeX: p.lKneeX,
    }));
    toast.success('已左右镜像当前动作');
  };

  const randomPose = () => {
    const r = (min: number, max: number) => min + Math.random() * (max - min);
    setPoseState({
      torsoX: r(-0.18, 0.25),
      torsoY: r(-0.4, 0.4),
      torsoZ: r(-0.12, 0.12),
      headX: r(-0.2, 0.2),
      headY: r(-0.45, 0.45),
      headZ: r(-0.14, 0.14),
      lShoulderX: r(-1.6, 0.4),
      lShoulderZ: r(0.1, 0.8),
      lElbowX: r(-1.5, -0.1),
      rShoulderX: r(-1.6, 0.4),
      rShoulderZ: r(-0.8, -0.1),
      rElbowX: r(-1.5, -0.1),
      lHipX: r(-0.5, 0.4),
      lHipZ: r(0.02, 0.25),
      lKneeX: r(0.05, 0.7),
      rHipX: r(-0.5, 0.4),
      rHipZ: r(-0.25, -0.02),
      rKneeX: r(0.05, 0.7),
      pelvisYOffset: r(-0.08, 0),
    });
    setActivePresetLabel('随机自然动态');
  };

  const capturePng = (): string | null => {
    const s = sceneRef.current;
    if (!s) return null;
    s.renderer.render(s.scene, s.camera);
    return s.renderer.domElement.toDataURL('image/png');
  };

  const handleDownload = () => {
    const url = capturePng();
    if (!url) return;
    const a = document.createElement('a');
    a.href = url;
    a.download = `poseeasy-3d-${renderPass}-${lensMm}mm.png`;
    a.click();
    toast.success(`已导出 ${renderPass.toUpperCase()} PNG`);
  };

  const handleSendToRecipe = () => {
    const url = capturePng();
    if (!url) return;
    setCustomPose({
      id: `3d_${Date.now()}`,
      label: activePresetLabel,
      renderMode: renderPass,
      dataUrl: url,
      angleLabel: camLabel,
      lensMm,
      createdAt: Date.now(),
    });
    navigate('studio');
  };

  const slider = (label: string, key: keyof JointPose, min: number, max: number) => {
    const val = pose[key];
    const pct = ((val - min) / (max - min)) * 100;
    return (
      <label className="block space-y-0.5">
        <div className="flex justify-between text-[11px]">
          <span className="text-[var(--text-muted)]">{label}</span>
          <span className="font-mono-tech text-[var(--text-faint)]">{Math.round((val * 180) / Math.PI)}°</span>
        </div>
        <input
          type="range"
          min={min}
          max={max}
          step={0.02}
          value={val}
          style={{ '--slider-progress': `${pct}%` } as React.CSSProperties}
          onChange={(e) => setPoseState((prev) => ({ ...prev, [key]: Number(e.target.value) }))}
          className="atelier-slider"
        />
      </label>
    );
  };

  return (
    <div className="mx-auto max-w-[1480px] px-4 md:px-6 py-7 pb-24 lg:pb-14">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-hair)] pb-5">
        <div>
          <p className="font-mono-tech text-[10.5px] uppercase tracking-[0.16em] text-[var(--depth)]">
            INTERACTIVE 3D STUDIO · THREE.JS
          </p>
          <h1 className="mt-1 font-display text-[clamp(2rem,4vw,3.1rem)] leading-none text-[var(--text-ink)]">
            3D 交互式人偶工坊
          </h1>
          <p className="mt-2 text-[13px] text-[var(--text-muted)]">
            拖拽旋转视角、滚轮缩放焦距；实时切换素体白模 / Depth 深度图 / Normal 法线 / OpenPose 骨骼，一键拍入配方槽。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={mirrorPose}
            className="flex h-9 items-center gap-1.5 rounded-full border border-[var(--border-hair)] bg-[var(--bg-surface)] px-3.5 text-[12px] font-medium text-[var(--text-ink)] hover:border-[var(--border-strong)] cursor-pointer"
          >
            <FlipHorizontal2 className="h-3.5 w-3.5" /> 镜像
          </button>
          <button
            type="button"
            onClick={randomPose}
            className="flex h-9 items-center gap-1.5 rounded-full border border-[var(--border-hair)] bg-[var(--bg-surface)] px-3.5 text-[12px] font-medium text-[var(--text-ink)] hover:border-[var(--accent)] cursor-pointer"
          >
            <Dices className="h-3.5 w-3.5" /> 随机动态
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="flex h-9 items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 text-[12px] font-medium text-[var(--text-ink)] hover:border-[var(--accent)] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" /> 导出 PNG
          </button>
          <button
            type="button"
            onClick={handleSendToRecipe}
            className="flex h-9 items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 text-[12.5px] font-semibold text-white hover:bg-[var(--accent-hover)] cursor-pointer"
          >
            <Plus className="h-4 w-4" /> 拍入配方槽
          </button>
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_350px]">
        {/* 3D Viewport */}
        <div className="atelier-card flex flex-col overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hair)] px-4 py-2.5">
            <div className="flex flex-wrap items-center gap-1 rounded-full bg-[var(--bg-subtle)] p-1">
              {([
                ['clay', '素体白模'],
                ['depth', 'Depth 深度'],
                ['normal', 'Normal 法线'],
                ['openpose', 'OpenPose 骨骼'],
              ] as [RenderPass, string][]).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setRenderPass(id)}
                  className={`rounded-full px-3 py-1 text-[12px] font-medium cursor-pointer ${
                    renderPass === id
                      ? id === 'clay'
                        ? 'bg-[var(--text-ink)] text-[var(--bg-canvas)]'
                        : 'bg-[var(--depth)] text-white'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-ink)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1">
              {CAMERA_PRESETS.map((cp) => (
                <button
                  key={cp.id}
                  type="button"
                  onClick={() => setCamPreset(cp)}
                  className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[11.5px] cursor-pointer ${
                    camLabel === cp.label
                      ? 'bg-[var(--accent-soft)] text-[var(--accent)] font-medium'
                      : 'text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  <Camera className="h-3 w-3" /> {cp.label}
                </button>
              ))}
            </div>
          </div>

          <div className="relative">
            <div
              ref={mountRef}
              className="h-[min(66dvb,600px)] w-full cursor-grab active:cursor-grabbing"
            />
            <span className="pointer-events-none absolute left-3 bottom-3 rounded-full bg-black/55 px-2.5 py-1 font-mono-tech text-[10px] text-white/90 backdrop-blur-sm">
              拖拽旋转 · 滚轮缩放 · {renderPass.toUpperCase()}
            </span>
          </div>

          {/* Preset pose strip */}
          <div className="flex gap-1.5 overflow-x-auto border-t border-[var(--border-hair)] p-3 no-scrollbar">
            {POSE_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setPoseState(p.pose);
                  setActivePresetLabel(p.label);
                }}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-[12px] font-medium cursor-pointer ${
                  activePresetLabel === p.label
                    ? 'bg-[var(--text-ink)] text-[var(--bg-canvas)]'
                    : 'border border-[var(--border-hair)] bg-[var(--bg-canvas)] text-[var(--text-ink)] hover:border-[var(--accent)]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Control Inspector */}
        <aside className="atelier-card flex max-h-[78dvb] flex-col gap-5 overflow-y-auto p-5">
          {/* Body Archetype */}
          <div>
            <p className="font-mono-tech text-[10.5px] uppercase tracking-wider text-[var(--text-faint)]">
              体型比例 Archetype
            </p>
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              {(Object.keys(ARCHETYPES) as Archetype[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setArchetype(k)}
                  className={`rounded-lg border px-2.5 py-1.5 text-[12px] font-medium cursor-pointer ${
                    archetype === k
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-[var(--border-hair)] bg-[var(--bg-canvas)] text-[var(--text-ink)]'
                  }`}
                >
                  {ARCHETYPES[k].label}
                </button>
              ))}
            </div>
          </div>

          {/* Lens & Lighting */}
          <div className="space-y-3 border-t border-[var(--border-hair)] pt-4">
            <div>
              <p className="font-mono-tech text-[10.5px] uppercase tracking-wider text-[var(--text-faint)]">
                镜头焦段 Lens · {lensMm}mm
              </p>
              <div className="mt-2 grid grid-cols-5 gap-1">
                {[24, 35, 50, 85, 135].map((mm) => (
                  <button
                    key={mm}
                    type="button"
                    onClick={() => setLensMm(mm)}
                    className={`rounded-lg py-1 font-mono-tech text-[11px] cursor-pointer ${
                      lensMm === mm
                        ? 'bg-[var(--text-ink)] text-[var(--bg-canvas)]'
                        : 'border border-[var(--border-hair)] bg-[var(--bg-canvas)] text-[var(--text-muted)]'
                    }`}
                  >
                    {mm}
                  </button>
                ))}
              </div>
            </div>

            <label className="block">
              <div className="flex justify-between text-[11px]">
                <span className="text-[var(--text-muted)]">主光方位角</span>
                <span className="font-mono-tech text-[var(--text-faint)]">{lightAngle}°</span>
              </div>
              <input
                type="range"
                min={-180}
                max={180}
                value={lightAngle}
                style={{ '--slider-progress': `${((lightAngle + 180) / 360) * 100}%` } as React.CSSProperties}
                onChange={(e) => setLightAngle(Number(e.target.value))}
                className="atelier-slider"
              />
            </label>
          </div>

          {/* Joint Sliders */}
          <div className="space-y-2 border-t border-[var(--border-hair)] pt-4">
            <div className="flex items-center justify-between">
              <p className="font-mono-tech text-[10.5px] uppercase tracking-wider text-[var(--text-faint)]">
                骨骼微调 FK Joints
              </p>
              <button
                type="button"
                onClick={() => { setPoseState(NEUTRAL_POSE); setActivePresetLabel('复位站姿'); }}
                className="flex items-center gap-1 text-[11px] text-[var(--accent)] hover:underline cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" /> 复位
              </button>
            </div>
            {slider('躯干前倾/后仰', 'torsoX', -0.6, 0.7)}
            {slider('躯干扭转', 'torsoY', -0.9, 0.9)}
            {slider('头部左右转', 'headY', -1.2, 1.2)}
            {slider('头部俯仰', 'headX', -0.6, 0.6)}
            {slider('左肩前后抬', 'lShoulderX', -2.9, 0.9)}
            {slider('左肩外展', 'lShoulderZ', -0.2, 1.4)}
            {slider('左肘弯曲', 'lElbowX', -2.2, 0)}
            {slider('右肩前后抬', 'rShoulderX', -2.9, 0.9)}
            {slider('右肩外展', 'rShoulderZ', -1.4, 0.2)}
            {slider('右肘弯曲', 'rElbowX', -2.2, 0)}
            {slider('左髋前后', 'lHipX', -1.8, 0.8)}
            {slider('左膝弯曲', 'lKneeX', 0, 2.1)}
            {slider('右髋前后', 'rHipX', -1.8, 0.8)}
            {slider('右膝弯曲', 'rKneeX', 0, 2.1)}
          </div>
        </aside>
      </div>
    </div>
  );
}
