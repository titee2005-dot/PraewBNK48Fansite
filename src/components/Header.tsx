"use client";
import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from "react";
import { usePathname } from "next/navigation";
import {
  UserRound,
  Music2,
  Images,
  Clapperboard,
  UsersRound,
  TrainFront,
  ArrowRight,
  CalendarDays,
  CalendarRange,
  Heart,
  Mails,
  Zap,
  Moon,
  Sun,
  BookHeart,
  CalendarHeart,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { nav, openPages, pages } from "@/content/site";
import { SectionLink } from "./Effects";
import { eventDays } from "@/lib/planner";
import { usePlanners } from "./planner/usePlanners";
import { selectPlanner } from "./planner/location";
import { useSiteContent } from "./SiteContent";
import { Rail } from "./TrainArt";
import { useSchedule } from "./useSchedule";
import { useToday } from "./useToday";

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
const shortcuts = {
  schedule: CalendarDays,
  about: UserRound,
  journey: TrainFront,
  discography: Music2,
  series: Zap,
  gallery: Images,
  videos: Clapperboard,
  letters: Mails,
  follow: Heart,
  fanprojects: UsersRound,
};
const quickLinks = { ...nav, follow: "Follow", fanprojects: "Fan Club" };
const stops = Object.keys(nav);
// Pages the bar and the shortcuts do not already reach.
const extras = openPages.filter(
  (slug) =>
    !(slug in nav) &&
    !["special", "passport", "interviews", "stories"].includes(slug),
);
export function Header() {
  const path = usePathname() ?? "",
    reduce = useReducedMotion(),
    menu = useRef<HTMLDialogElement>(null);
  const today = useToday();
  // The link to the rounds wears the colour of the event they are at.
  const event = useSiteContent().planners.find((p) =>
    p.groups.some((g) => g.rounds.some((r) => today && r.day >= today)),
  );
  // The next event where everybody's rounds are known has a link of its own below that one.
  const plannerOf = usePlanners();
  const shared = useSchedule().next.find(
    (e) => !e.promo && plannerOf(e)?.others,
  );
  const [solid, setSolid] = useState(false);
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
  // Follow and the fan club come after the last stop in the bar.
  const reached = ["follow", "fanprojects"].includes(current)
    ? stops.length - 1
    : stops.indexOf(current);
  useEffect(() => {
    if (path !== "/") return;
    const bands = Array.from(
      document.querySelectorAll<HTMLElement>("[data-section]"),
    );
    let frame = 0;
    function measure() {
      frame = 0;
      setSolid(scrollY > 45);
      const cutoff = Math.min(innerHeight * 0.34, 260);
      const active = bands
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
  function toggleTheme() {
    const root = document.documentElement;
    const toggle = () => {
      root.dataset.theme = root.dataset.theme === "night" ? "day" : "night";
      try {
        localStorage.setItem("journey-theme", root.dataset.theme);
      } catch {}
    };
    if (!reduce && document.startViewTransition)
      // Resizing the window cuts the fade short. The theme has changed all the same.
      document.startViewTransition(toggle).ready.catch(() => {});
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
            Beside Praew<span>.</span>
            <small>PRAEW BNK48 FANSITE</small>
          </span>
        </SectionLink>
        <nav aria-label="เมนูหลัก">
          {Object.entries(nav).map(([slug, label], i) => (
            <SectionLink
              key={slug}
              section={slug}
              lang="en"
              data-passed={path === "/" && i <= reached}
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
          <Link
            className="navPassport"
            lang="en"
            href="/passport"
            aria-label="My Passport"
            title="My Passport"
            aria-current={current === "passport" ? "page" : undefined}
          >
            <BookHeart size={20} aria-hidden />
          </Link>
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
            aria-label="ช่องทางติดตามแพรว"
          >
            <Heart size={17} fill="currentColor" />
            <span>ติดตาม</span>
          </SectionLink>
          <button
            className="themeSwitch"
            aria-label="เปลี่ยนธีมกลางวันและกลางคืน"
            onClick={toggleTheme}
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
            {extras.length > 0 && (
              <>
                <p className="directoryTop">มุมแฟนคลับ</p>
                <div className="detailList">
                  {extras.map((slug) => {
                    const rounds = slug === "planner" && event;
                    return (
                      <Link
                        key={slug}
                        className={rounds ? "menuRounds" : undefined}
                        style={
                          rounds
                            ? ({ "--event": rounds.color } as CSSProperties)
                            : undefined
                        }
                        aria-current={path === "/" + slug ? "page" : undefined}
                        href={"/" + slug}
                        onNavigate={
                          slug === "planner"
                            ? () => selectPlanner({})
                            : undefined
                        }
                        onClick={closeMenu}
                      >
                        {rounds && <CalendarHeart size={18} aria-hidden />}
                        {rounds ? (
                          <span lang="en">Praew’s Schedule</span>
                        ) : (
                          pages[slug][1]
                        )}
                        {!rounds && <ArrowRight size={17} />}
                      </Link>
                    );
                  })}
                  {shared && (
                    <Link
                      className="menuPlanner"
                      lang="en"
                      href="/planner"
                      onNavigate={() =>
                        selectPlanner({
                          event: String(shared.id),
                          // What is on comes first on the day itself.
                          view: eventDays(shared).includes(today)
                            ? "now"
                            : "all",
                        })
                      }
                      onClick={closeMenu}
                    >
                      <CalendarRange size={18} aria-hidden />
                      Planner
                    </Link>
                  )}
                </div>
              </>
            )}
            <Link
              className="menuPassport"
              lang="en"
              href="/passport"
              aria-current={current === "passport" ? "page" : undefined}
              onClick={closeMenu}
            >
              <BookHeart size={18} aria-hidden />
              My Passport
            </Link>
          </div>
        </dialog>
      </motion.header>
      <div className="directoryShade" aria-hidden="true" onClick={closeMenu} />
    </>
  );
}
