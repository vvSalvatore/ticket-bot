import { SiPython, SiJavascript, SiGo, SiSharp, SiOpenjdk } from "react-icons/si";

export const LANG_META = {
  python:  { name: "Python",   Icon: SiPython,      color: "#3776AB" },
  nodejs:  { name: "Node.js",  Icon: SiJavascript,  color: "#F7DF1E" },
  java:    { name: "Java",     Icon: SiOpenjdk,     color: "#ED8B00" },
  go:      { name: "Go",       Icon: SiGo,          color: "#00ADD8" },
  csharp:  { name: "C#",       Icon: SiSharp,       color: "#9B4F96" },
};

export const PLAN_META = {
  free:           { color: "#94a3b8", glow: "rgba(148,163,184,0.4)" },
  basic:          { color: "#3b82f6", glow: "rgba(59,130,246,0.55)" },
  premium:        { color: "#a855f7", glow: "rgba(168,85,247,0.55)" },
  vip:            { color: "#06b6d4", glow: "rgba(6,182,212,0.55)" },
  north_friends:  { color: "#f59e0b", glow: "rgba(245,158,11,0.55)" },
};
