import {
  Camera,
  Coffee,
  Dices,
  FlaskConical,
  Gamepad2,
  Handshake,
  MessageCircleHeart,
  Mic,
  PartyPopper,
  PenLine,
  Plane,
  ShoppingBag,
  Snowflake,
  Sparkles,
  Stamp,
  Timer,
  type LucideIcon,
} from "lucide-react";
import type { PlanGroup, Planner } from "@/lib/planner";

// Every activity has a colour, by its place in the list unless it names one, and a sign by its name.
const tones = 8;
const signs: [RegExp, LucideIcon][] = [
  [/snap|photo|cheki|2.?shot|ถ่ายรูป/i, Camera],
  [/stamp|แสตมป์|ตราปั๊ม/i, Stamp],
  [/party|ปาร์ตี้/i, PartyPopper],
  [/snow/i, Snowflake],
  [/บิน|plane|fly/i, Plane],
  [/เวลา|time/i, Timer],
  [/ฟิสิกส์|physics|science/i, FlaskConical],
  [/tap|game|เกม/i, Gamepad2],
  [/roll|dice|hop/i, Dices],
  [/cha\b|cafe|coffee|tea|ชงชา|คาเฟ่/i, Coffee],
  [/merch|shop|goods|สินค้า|สหกรณ์/i, ShoppingBag],
  [/hand ?shake|hi.?touch|จับมือ/i, Handshake],
  [/sign|เซ็น/i, PenLine],
  [/talk|คุย/i, MessageCircleHeart],
  [/sing|stage|live|perform|เพลง|โชว์/i, Mic],
];
export function lookOf(planner: Planner, group: PlanGroup) {
  return {
    tone:
      group.tone ?? planner.groups.findIndex((g) => g.id === group.id) % tones,
    Sign: signs.find(([name]) => name.test(group.activity))?.[1] ?? Sparkles,
  };
}
