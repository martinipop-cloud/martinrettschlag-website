"use client";

import { useEffect, useRef, useState } from "react";

/** Elemente, über denen der Punkt größer wird. */
const KLICKBAR = 'a, button, [role="button"], label, select, summary';

/** Elemente, in denen der normale Textcursor bleibt und der Punkt verschwindet. */
const TEXTFELD = 'input, textarea, [contenteditable="true"], iframe';

/**
 * Eigener Mauszeiger: ein Dreieck, das die Farbe des Hintergrunds umkehrt.
 * (Die Namen „Punkt“ und .cursor-punkt stammen aus der ersten Fassung.)
 *
 * Der Punkt ist weiß und liegt mit dem Mischmodus „difference“ über der
 * Seite – auf hellem Grund erscheint er dunkel, auf dunklem hell, auf Bildern
 * und Videos in der Gegenfarbe. Über Links und Schaltflächen wird er größer.
 *
 * Nur auf Geräten mit echter Maus. Auf Touch-Geräten bleibt alles wie gehabt.
 */
export function CustomCursor() {
  const [aktiv, setAktiv] = useState(false);
  const aussen = useRef<HTMLDivElement>(null);
  const innen = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const maus = window.matchMedia("(hover: hover) and (pointer: fine)");
    const pruefen = () => setAktiv(maus.matches);
    pruefen();
    maus.addEventListener("change", pruefen);
    return () => maus.removeEventListener("change", pruefen);
  }, []);

  useEffect(() => {
    if (!aktiv) return;

    const wurzel = document.documentElement;
    wurzel.classList.add("eigener-cursor");

    let zustand: "normal" | "gross" | "aus" = "aus";
    let letztesZiel: EventTarget | null = null;

    // Nur bei echter Änderung ins DOM schreiben – jedes setAttribute löst
    // sonst eine Neuberechnung der Darstellung aus, bei jeder Mausbewegung.
    function setzeZustand(neu: typeof zustand) {
      if (neu === zustand) return;
      zustand = neu;
      innen.current?.setAttribute("data-zustand", neu);
    }

    // Position sofort setzen, nicht erst im nächsten Animationsframe: Das
    // spart einen Frame Verzögerung gegenüber dem echten Mauszeiger.
    function onPosition(event: PointerEvent) {
      const element = aussen.current;
      if (element) {
        element.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0)`;
      }
    }

    // Ob über Link, Textfeld oder Fläche, ändert sich nur beim Wechsel des
    // Elements unter der Maus – nur dann wird nachgesehen.
    function onMove(event: PointerEvent) {
      if (event.target === letztesZiel && zustand !== "aus") return;
      letztesZiel = event.target;
      const ziel = event.target as Element | null;
      if (ziel?.closest?.(TEXTFELD)) setzeZustand("aus");
      else if (ziel?.closest?.(KLICKBAR)) setzeZustand("gross");
      else setzeZustand("normal");
    }

    // „pointerrawupdate“ (Chrome, Edge) meldet Bewegungen ohne Bündelung
    // auf den Bildtakt und damit früher als „pointermove“.
    const positionsEreignis =
      "onpointerrawupdate" in window ? "pointerrawupdate" : "pointermove";

    const onDown = () => innen.current?.setAttribute("data-gedrueckt", "");
    const onUp = () => innen.current?.removeAttribute("data-gedrueckt");
    const onLeave = () => {
      letztesZiel = null;
      setzeZustand("aus");
    };

    document.addEventListener(positionsEreignis, onPosition as EventListener, {
      passive: true,
    });
    document.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("pointerup", onUp);
    wurzel.addEventListener("pointerleave", onLeave);

    return () => {
      wurzel.classList.remove("eigener-cursor");
      document.removeEventListener(positionsEreignis, onPosition as EventListener);
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("pointerup", onUp);
      wurzel.removeEventListener("pointerleave", onLeave);
    };
  }, [aktiv]);

  if (!aktiv) return null;

  return (
    <div
      ref={aussen}
      aria-hidden="true"
      // will-change: eigene Grafikebene, damit der Browser beim Bewegen nur
      // diese Ebene verschiebt, statt die Seite darunter neu zu zeichnen.
      className="pointer-events-none fixed top-0 left-0 z-[9999] mix-blend-difference will-change-transform"
    >
      {/* Startet unsichtbar und erscheint mit der ersten Mausbewegung. */}
      <div ref={innen} data-zustand="aus" className="cursor-punkt" />
    </div>
  );
}
