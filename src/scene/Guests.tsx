import { useEffect, useRef, useState } from 'react';
import { GUEST_SCALE, guest } from '../../shared/guest';
import { GUEST_DESKS } from '../../shared/terrain';
import type { CreatureEntity } from '../../shared/entities';
import type { Person } from '../live/useShared';
import { Creature } from './Creature';
import { Desk } from './Desk';

/** Other people working right now, each at a desk of their own. */
export function Guests({ people, onWave }: { people: Person[]; onWave: (id: string) => void }) {
  const [shown, setShown] = useState<{ who: Person; as: CreatureEntity }[]>([]), before = useRef(new Map<string, { who: Person; as: CreatureEntity }>());
  useEffect(() => {
    const next = new Map<string, { who: Person; as: CreatureEntity }>();
    for (const who of people) {
      if (who.spot === null) continue; const old = before.current.get(who.id);
      next.set(who.id, old && old.who.waves === who.waves && old.who.spot === who.spot ? old : { who, as: guest(who.id, who.face, who.spot, Date.now(), old && who.waves > old.who.waves ? Date.now() : 0) });
    }
    before.current = next; setShown([...next.values()]);
  }, [people]);
  const pick = useRef(onWave); pick.current = onWave;
  const [wave] = useState(() => (id: string) => pick.current(id.slice('guest-'.length)));
  return shown.map(({ who, as }) => <group key={who.id}><Creature creature={as} onPick={wave} /><Desk worker={as} at={GUEST_DESKS[who.spot!]} scale={GUEST_SCALE} /></group>);
}
