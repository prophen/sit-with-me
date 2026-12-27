import { Canvas } from '@react-three/fiber';
import { Component, useState, type ReactNode } from 'react';
import { NeutralToneMapping, PCFShadowMap } from 'three';
import { STARTER_PLANTS } from '../shared/starters';
import { useLocalLife } from './life/localLife';
import { CameraRig } from './scene/CameraRig';
import { Creature } from './scene/Creature';
import { Effects } from './scene/Effects';
import { Land } from './scene/Land';
import { Plant } from './scene/Plant';
import { Daylight, Sky, SmallLife } from './scene/Sky';
import { Water } from './scene/Water';

/** Phones and small tablets get fewer pixels and no lens effects. */
const low = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 600;

function Life() {
  const creatures = useLocalLife(STARTER_PLANTS);
  return <>{creatures.map(c => <Creature key={c.id} creature={c} />)}</>;
}

class Fallback extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <div className="notice" role="alert"><h1>The island could not load</h1><p>It needs WebGL for 3D graphics. Turn on hardware acceleration in your browser settings, or try another browser.</p><button onClick={() => location.reload()}>Try again</button></div> : this.props.children; }
}

export function App() {
  const [ready, setReady] = useState(false);
  return (
    <Fallback>
      <main className="island" data-ready={ready} aria-label="A 3D island with plants and creatures. Drag to look around, scroll or pinch to zoom.">
        <Canvas shadows={{ type: PCFShadowMap }} dpr={[1, low ? 1.5 : 2]} camera={{ fov: 30, near: 0.5, far: 220, position: [-4, 19, 40] }} gl={{ antialias: low, powerPreference: 'high-performance', toneMapping: NeutralToneMapping }} onCreated={state => { if (import.meta.env.DEV) Object.assign(window, { island: state.get }); setReady(true); }}>
          <Daylight low={low} />
          <Sky />
          <Water />
          <Land low={low} />
          <SmallLife />
          {STARTER_PLANTS.map((p, i) => <Plant key={p.id} plant={p} delay={0.3 + i * 0.03} />)}
          <Life />
          <CameraRig />
          {!low && <Effects />}
        </Canvas>
      </main>
      <h1 className="title">The Island That Never Sleeps</h1>
    </Fallback>
  );
}
