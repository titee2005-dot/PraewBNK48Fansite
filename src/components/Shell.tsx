"use client";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { usePathname } from "next/navigation";
import {
  ChevronDown,
  House,
  UserRound,
  Music2,
  Images,
  Clapperboard,
  UsersRound,
  Layers3,
  TrainFront,
  ArrowRight,
  CalendarDays,
  Heart,
  Moon,
  Sun,
} from "lucide-react";
import { nav, pages, coverPhotos, sections } from "@/content/site";

import { motion, useReducedMotion } from "motion/react";

// Only the reflected light moves. The controls and photo stay still.
function reflectLight(event: PointerEvent<HTMLElement>) {
  if (
    event.pointerType !== "mouse" ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return;
  const element = event.currentTarget;
  const rect = element.getBoundingClientRect();
  element.style.setProperty(
    "--glint-x",
    (((event.clientX - rect.left) / rect.width) * 100).toFixed(1) + "%",
  );
  element.style.setProperty(
    "--glint-y",
    (((event.clientY - rect.top) / rect.height) * 100).toFixed(1) + "%",
  );
}
function resetLight(event: PointerEvent<HTMLElement>) {
  event.currentTarget.style.removeProperty("--glint-x");
  event.currentTarget.style.removeProperty("--glint-y");
}
export function Rail() {
  return (
    <svg
      viewBox="0 0 58 52"
      width="49"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M9 34V17a16 16 0 0 1 32 0v17M4 39h42M1 44h48M18 40l-6 10m20-10 6 10M17 48h16M5 25H1m47 0h-3m2 5h9M3 30H1" />
      <rect x="14" y="10" width="22" height="26" rx="5" />
      <path d="M14 24h22M25 14v10m-10-9h20M23 6h4" />
      <circle cx="19" cy="30" r="1.5" />
      <circle cx="31" cy="30" r="1.5" />
    </svg>
  );
}
export function Route() {
  return (
    <svg
      className="route"
      aria-hidden
      width="142"
      height="32"
      viewBox="0 0 142 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
    >
      <circle cx="5" cy="22" r="3" />
      <path
        className="track"
        strokeDasharray="4 4"
        d="M10 22C45 23 39 1 68 10S89 31 117 12"
      />
      <path d="m115 9 23-6-12 20-2-10-9-4Zm9 4 14-10" />
    </svg>
  );
}
let pageScroll: import("lenis").default | null = null;
function SectionLink({
  section,
  onClick,
  ...props
}: Omit<React.ComponentProps<typeof Link>, "href"> & { section: string }) {
  const path = usePathname();
  const hash = "#" + sections[section];
  return (
    <Link
      {...props}
      href={"/" + hash}
      onClick={(e) => {
        onClick?.(e);
        if (
          path !== "/" ||
          e.defaultPrevented ||
          e.ctrlKey ||
          e.metaKey ||
          e.shiftKey ||
          e.altKey
        )
          return;
        const target = document.getElementById(sections[section]);
        if (!target) return;
        e.preventDefault();
        e.stopPropagation();
        if (location.hash !== hash) history.pushState(null, "", hash);
        target.focus({ preventScroll: true });
        if (pageScroll) pageScroll.scrollTo(target, { duration: 0.78 });
        else
          target.scrollIntoView({
            behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
              ? "instant"
              : "smooth",
          });
      }}
    />
  );
}
const shortcuts = {
  home: House,
  schedule: CalendarDays,
  about: UserRound,
  journey: TrainFront,
  discography: Music2,
  gallery: Images,
  videos: Clapperboard,
  follow: Heart,
  fanprojects: UsersRound,
};
const quickLinks = { ...nav, follow: "Follow", fanprojects: "Fan Club" };
export function Header() {
  const path = usePathname(),
    reduce = useReducedMotion(),
    menu = useRef<HTMLDialogElement>(null);
  const [solid, set] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  function closeMenu() {
    menu.current?.close();
    setMenuOpen(false);
  }
  useEffect(() => {
    if (!menuOpen) return;
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") closeMenu();
    }
    function leaveMenu(event: FocusEvent) {
      if (
        event.target instanceof Element &&
        !event.target.closest("header, #site-menu")
      )
        closeMenu();
    }
    document.addEventListener("keydown", escape);
    document.addEventListener("focusin", leaveMenu);
    return () => {
      document.removeEventListener("keydown", escape);
      document.removeEventListener("focusin", leaveMenu);
    };
  }, [menuOpen]);
  const [visible, setVisible] = useState("home");
  const current = path === "/" ? visible : path.split("/")[1];
  useEffect(() => {
    if (path !== "/") return;
    const stops = Array.from(
      document.querySelectorAll<HTMLElement>("[data-section]"),
    );
    let frame = 0;
    function measure() {
      frame = 0;
      set(scrollY > 45);
      const cutoff = Math.min(innerHeight * 0.34, 260);
      const active = stops
        .filter((el) => el.getBoundingClientRect().top <= cutoff)
        .at(-1);
      setVisible(active?.dataset.section || "home");
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(measure);
    }
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      cancelAnimationFrame(frame);
    };
  }, [path]);
  function theme() {
    const root = document.documentElement;
    const toggle = () => {
      root.dataset.theme = root.dataset.theme === "night" ? "day" : "night";
      try {
        localStorage.setItem("journey-theme", root.dataset.theme);
      } catch {}
    };
    if (!reduce && document.startViewTransition)
      document.startViewTransition(toggle);
    else toggle();
  }
  return (
    <>
      <motion.header
        layoutRoot
        onClickCapture={(event) => {
          if (
            menuOpen &&
            (event.target as Element).closest(".brand, .followJump")
          )
            closeMenu();
        }}
        className={path === "/" && !solid ? "top" : ""}
        onPointerMove={reflectLight}
        onPointerLeave={resetLight}
      >
        <SectionLink section="home" className="brand">
          <Rail />
          <span>
            Praew<span>.</span>
            <small>BNK48 FANSITE</small>
          </span>
        </SectionLink>
        <nav aria-label="เมนูหลัก">
          {Object.entries(nav).map(([slug, label]) => (
            <SectionLink
              key={slug}
              section={slug}
              aria-current={current === slug ? "location" : undefined}
            >
              {current === slug && (
                <motion.span
                  aria-hidden="true"
                  className="navLens"
                  layoutId="current-page"
                  initial={false}
                  transition={
                    reduce
                      ? { duration: 0 }
                      : {
                          type: "spring",
                          stiffness: 365,
                          damping: 30,
                          mass: 0.95,
                        }
                  }
                  style={{ borderRadius: 32 }}
                />
              )}
              <span>{label}</span>
            </SectionLink>
          ))}
        </nav>
        <div className="tools">
          <SectionLink
            className="followJump"
            section="follow"
            aria-current={
              ["follow", "fanprojects"].includes(current)
                ? "location"
                : undefined
            }
            aria-label="Follow Praew"
          >
            <Heart size={17} fill="currentColor" />
            <span>Follow</span>
          </SectionLink>
          <button
            className="themeSwitch"
            aria-label="เปลี่ยนธีมกลางวันและกลางคืน"
            onClick={theme}
          >
            <Moon className="moon" />
            <Sun className="sun" />
          </button>
          <button
            className="menuToggle"
            aria-haspopup="dialog"
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "ปิดเมนู" : "เปิดเมนู"}
            aria-controls="site-menu"
            onClick={() => {
              if (menu.current?.open) return closeMenu();
              setExpanded(false);
              menu.current?.show();
              setMenuOpen(true);
              menu.current?.scrollTo(0, 0);
              menu.current?.querySelector(".directoryBody")?.scrollTo(0, 0);
            }}
          >
            <span aria-hidden="true" className="menuGlyph">
              <span />
              <span />
              <span />
            </span>
          </button>
        </div>
        <dialog
          id="site-menu"
          className="directory"
          aria-label="เมนูเว็บไซต์"
          ref={menu}
          data-lenis-prevent
          inert={!menuOpen}
          onClose={() => {
            if (!menu.current?.open) setMenuOpen(false);
          }}
        >
          <div className="directoryBody">
            <div className="directoryTop">
              <span>ทางลัดหน้าแรก</span>
            </div>
            <div className="directoryStops">
              {Object.entries(quickLinks).map(([slug, label], i) => {
                const Icon = shortcuts[slug as keyof typeof shortcuts];
                return (
                  <SectionLink
                    key={slug}
                    section={slug}
                    aria-current={current === slug ? "location" : undefined}
                    onClick={closeMenu}
                    style={{ animationDelay: i * 22 + "ms" }}
                  >
                    <Icon size={21} aria-hidden />
                    {label}
                  </SectionLink>
                );
              })}
            </div>
            <button
              className="directoryGroup"
              aria-expanded={expanded}
              aria-controls="detail-links"
              onClick={() => setExpanded(!expanded)}
            >
              <Layers3 size={19} aria-hidden />
              หน้ารายละเอียดและเครื่องมือ
              <ChevronDown size={18} aria-hidden />
            </button>
            <div id="detail-links" className="detailFold" inert={!expanded}>
              <div className="detailList">
                {Object.entries(pages).map(([slug, [label]]) => (
                  <Link
                    key={slug}
                    aria-current={path === "/" + slug ? "page" : undefined}
                    href={"/" + slug}
                    onClick={closeMenu}
                  >
                    {label}
                    <ArrowRight size={17} />
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </dialog>
      </motion.header>
      <div className="directoryShade" aria-hidden="true" onClick={closeMenu} />
    </>
  );
}
export function Effects() {
  const path = usePathname();
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    if (media.matches) return;
    let ended = false,
      clean = () => {};
    Promise.all([import("gsap"), import("gsap/ScrollTrigger"), import("lenis")])
      .then(([{ gsap }, { ScrollTrigger }, { default: Lenis }]) => {
        if (ended) return;
        gsap.registerPlugin(ScrollTrigger);
        const lenis = matchMedia("(pointer:fine)").matches
          ? new Lenis({
              autoRaf: true,
              anchors: true,
              prevent: () => !!document.querySelector("dialog[open],.pswp"),
            })
          : null;
        pageScroll = lenis;
        const ctx = gsap.context(() => {
          if (path === "/") {
            gsap.to(".land", {
              yPercent: 3,
              ease: "none",
              scrollTrigger: {
                trigger: ".hero",
                scrub: true,
                start: "top top",
                end: "bottom top",
              },
            });
            gsap.to(".track", {
              strokeDashoffset: -65,
              scrollTrigger: {
                trigger: ".hero",
                start: "top top",
                scrub: true,
              },
            });
          }
          gsap.utils
            .toArray<HTMLElement>(".chapter h2,.review article,.spread figure")
            .forEach((el) =>
              gsap.from(el, {
                y: 26,
                opacity: 0.25,
                duration: 0.75,
                scrollTrigger: { trigger: el, start: "top 96%", once: true },
              }),
            );
        });
        clean = () => {
          ctx.revert();
          pageScroll = null;
          lenis?.destroy();
        };
      })
      .catch(() => {});
    return () => {
      ended = true;
      clean();
    };
  }, [path]);
  return null;
}
export function Hero() {
  const [hover, hold] = useState(false);
  const [index, choose] = useState(0),
    photo = coverPhotos[coverPhotos.length - 1 - index],
    intro = useRef<HTMLDivElement>(null),
    touchStart = useRef<{ x: number; y: number } | null>(null),
    reduce = useReducedMotion();
  const step = (direction: number) =>
    choose(
      (current) => (current + coverPhotos.length + direction) % coverPhotos.length,
    );
  useEffect(() => {
    if (hover || reduce) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) choose((n) => (n + 1) % coverPhotos.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [index, hover, reduce]);
  useEffect(() => {
    try {
      if (
        location.hash ||
        sessionStorage.getItem("arrival") ||
        matchMedia("(prefers-reduced-motion: reduce)").matches
      )
        return;
      sessionStorage.setItem("arrival", "1");
      intro.current?.classList.add("show");
    } catch {}
  }, []);
  return (
    <>
      <div
        className="opening"
        ref={intro}
        onAnimationEnd={(e) => {
          if (e.target === intro.current)
            intro.current?.classList.remove("show");
        }}
      >
        <strong>PRAEW</strong>
        <Route />
        <button onClick={() => intro.current?.classList.remove("show")}>
          Skip <ArrowRight size={16} />
        </button>
      </div>
      <section className="hero" id="home" tabIndex={-1} data-section="home">
        <svg className="coastalLine" aria-hidden="true" viewBox="0 0 1440 280" preserveAspectRatio="xMidYMax slice">
<path d="M0 154Q182 206 405 143T815 161T1157 135T1440 142V280H0" fill="#9ccddd" opacity=".43"/>
<path d="M0 171Q156 134 339 192T752 202T1170 191T1440 172V280H0" fill="#82bdd2" opacity=".5"/>
<path d="M0 216H1440V280H0" fill="#b0dded"/>
<path d="M0 224h342m36 22h310m336-19h261m-745 36h423" stroke="#fff" opacity=".54" strokeWidth="3" strokeLinecap="round"/>
<g stroke="#5e92ae" fill="none"><path d="M0 190H1440" strokeWidth="7"/><path d="M0 197H1440" strokeWidth="2"/>{Array.from({length:16},(_,i)=><path key={i} transform={"translate("+i*94+" 197)"} d="M0 0v98M0 62L45 0l49 62" strokeWidth="6"/>)}</g>
<g className="littleLocal">{[0,1,2].map(i=><g key={i} transform={"translate("+i*105+" 143)"}><rect y="36" width="106" height="8" rx="4" fill="#436c8d"/><rect width="103" height="40" rx="8" fill="#fffcf6"/><path d="M0 29h103" stroke="#f695aa" strokeWidth="7"/>{[0,1,2,3,4].map(j=><rect key={j} x={6+j*19} y="7" width="15" height="14" rx="3" fill="#6d96b1"/>)}</g>)}</g></svg>
<div className="coverWindow"><div
          className="coverStage"
          onTouchStart={({ touches }) => {
            touchStart.current =
              touches.length === 1
                ? { x: touches[0].clientX, y: touches[0].clientY }
                : null;
          }}
          onTouchCancel={() => {
            touchStart.current = null;
          }}
          onTouchEnd={({ changedTouches }) => {
            const start = touchStart.current;
            touchStart.current = null;
            if (!start) return;
            const dx = changedTouches[0].clientX - start.x;
            const dy = changedTouches[0].clientY - start.y;
            if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.5)
              step(dx < 0 ? 1 : -1);
          }}
        >
          {coverPhotos.map((item) => (
            <motion.div
              className="coverFrame"
              data-cutout={item.src.endsWith(".png")}
              key={item.src}
              initial={false}
              aria-hidden={item !== photo}
              animate={{
                opacity: item === photo ? 1 : 0,
                scale: item === photo ? 1 : 1.045,
              }}
              transition={{
                duration: reduce ? 0 : 1.05,
                ease: [0.32, 0, 0.18, 1],
              }}
            >
              <Image
                unoptimized
                src={item.src}
                alt={item.alt}
                fill
                loading="eager"
                draggable={false}
              />
            </motion.div>
          ))}
        </div>
        <div
          className="coverControls"
          onPointerEnter={(e) => {
            if (e.pointerType === "mouse") hold(true);
          }}
          onPointerLeave={() => hold(false)}
          role="group"
          aria-label="เลือกรูปแพรว"
        >
          {coverPhotos
            .map((item, i) => (
              <button
                className="coverDot"
                key={item.src}
                aria-label={"รูปที่ " + (coverPhotos.length - i)}
                aria-pressed={photo === item}
                onClick={() => choose(coverPhotos.length - 1 - i)}
              >
                <span />
              </button>
            ))
            .reverse()}
        </div>
        </div><div className="platform">
          <div className="heroCopy">
            <h1>
              <span className="hand">
                Somewhere with
                <svg
                  viewBox="0 0 50 45"
                  aria-hidden="true"
                  fill="none"
                  stroke="#ef92a5"
                  strokeWidth="5"
                  strokeLinecap="round"
                >
                  <path d="M9 20 6 4M22 24 33 6M29 36 46 32" />
                </svg>
              </span>
              <span className="praewName">
                Praew
                <svg viewBox="0 0 78 74" aria-hidden="true">
                  <defs>
                    <radialGradient id="rose" cx="38%" cy="26%" r="75%">
                      <stop stopColor="#ffd1d9" />
                      <stop offset=".57" stopColor="#ff92b0" />
                      <stop offset=".88" stopColor="#f66e95" />
                      <stop offset="1" stopColor="#ffc3d2" />
                    </radialGradient>
                  </defs>
                  <path
                    d="M39 68C-20 31 7-15 36 15C59-16 102 17 39 68Z"
                    fill="url(#rose)"
                    stroke="#fff"
                    strokeWidth="4"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M16 27q0-9 7-9"
                    fill="none"
                    stroke="#ffecee"
                    strokeLinecap="round"
                    strokeWidth="5"
                  />
                </svg>
              </span>
            </h1>
            <p className="coverSignature">Praewa Siriwattanasakdikul</p>
            <div className="coverLine"><TrainFront size={17} /> BNK48 <i/> GEN 6 <i/> TEAM BIII
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
