"use client";

import Mongle from "@/components/mongle/Mongle";
import { ROOM_ITEMS, accessoryById, unlockedRoomItems, type RoomItem } from "@/lib/mongle-closet";
import { getSkin } from "@/lib/mongle";
import { themeById } from "@/lib/discoveries";

/** 방금 저장한 기록이 준 것들. 저장 직후 한 번만 보여 준다 */
export interface Celebration {
  accessory: string | null;
  isNew: boolean;
  roomItem: string | null;
  discovery: { id: string; level: number } | null;
}

interface Props {
  days: number;
  look: string[];
  skinId: string;
  hiddenRoom: string[];
  celebration: Celebration | null;
  onOpenCloset: () => void;
}

// 러그는 바닥에 깔리도록 다른 가구보다 먼저 그린다
const FLOOR = new Set(["rug"]);

/** 몽글의 방 (원본: gratitude-lens 홈 화면) */
export default function MongleRoom({ days, look, skinId, hiddenRoom, celebration, onOpenCloset }: Props) {
  const items = unlockedRoomItems(days).filter((i) => !hiddenRoom.includes(i.id));
  const draw = (item: RoomItem) => (
    <div
      key={item.id}
      className={`room-item room-${item.id}${celebration?.roomItem === item.id ? " is-new" : ""}`}
      dangerouslySetInnerHTML={{ __html: item.svg }}
    />
  );

  return (
    <div className="scene-frame">
      <div className="home-scene">
        {items.filter((i) => FLOOR.has(i.id)).map(draw)}
        <div className="window" />
        <div className="sunbeam" />
        <div className="plant">
          <i className="plant-stem" />
          <i className="plant-leaf one" />
          <i className="plant-leaf two" />
          <i className="plant-leaf three" />
          <i className="plant-pot" />
        </div>
        <div className="books" />
        <div className="cushion" />
        <div className="cup" />
        {items.filter((i) => !FLOOR.has(i.id)).map(draw)}
        <div className={`mongle-wrap${celebration ? " is-celebrating" : ""}`}>
          <div>
            <Mongle accessories={look} newAccessory={celebration?.accessory ?? ""} skinId={skinId} />
          </div>
          {celebration && (
            <span className="celebrate-burst" aria-hidden="true"><i /><i /><i /><i /><i /></span>
          )}
        </div>
        {celebration && <Note c={celebration} />}
      </div>
      <button type="button" className="closet-button" onClick={onOpenCloset}>꾸미기</button>
    </div>
  );
}

function Note({ c }: { c: Celebration }) {
  const item = c.accessory ? accessoryById(c.accessory) : null;
  const room = c.roomItem ? ROOM_ITEMS.find((r) => r.id === c.roomItem) : null;
  const theme = c.discovery ? themeById(c.discovery.id) : null;
  if (!item && !room && !theme) return null;
  return (
    <div className="celebrate-note" role="status">
      {theme && <p><b>{c.discovery!.level >= 2 ? "깊어진 발견!" : "큰 발견!"}</b> 나는 {theme.title}</p>}
      {theme && c.discovery!.level === 1 && <p>{getSkin(theme.id).name} 스킨이 열렸어요</p>}
      {item && <p>{c.isNew ? <><b>새 소품!</b> {item.name}</> : <>오늘의 소품 · <b>{item.name}</b></>}</p>}
      {room && <p><b>{room.days}일째 선물</b> · {room.name}</p>}
    </div>
  );
}
