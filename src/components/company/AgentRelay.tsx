import React, { useEffect, useRef, useState } from 'react';
import { Brain, Home, Layers, Search, Workflow } from 'lucide-react';
import './agent-relay.css';

export interface RelayAgent {
  id: string;
  name: string;
  task: string;
  detail: string;
  color: string;
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}

const pulseSegments = [0.36, 0.22, 0.11, 0.04];

const englishAgents: RelayAgent[] = [
  {
    id: 'scout',
    name: 'Home scout',
    task: 'Find & match',
    detail: 'Finds homes that fit your move, budget, and timing.',
    color: '#818cf8',
    icon: Search,
  },
  {
    id: 'guide',
    name: 'Transition guide',
    task: 'Coordinate handover',
    detail: 'Keeps decisions, documents, and key handover in step.',
    color: '#a78bfa',
    icon: Home,
  },
  {
    id: 'steward',
    name: 'Property steward',
    task: 'Carry home history',
    detail: 'Carries property records forward while keeping tenancy data private.',
    color: '#ff8b82',
    icon: Layers,
  },
];
const polishAgents: RelayAgent[] = [
  { ...englishAgents[0], name: 'Poszukiwacz mieszkań', task: 'Dopasuj lokal', detail: 'Wyszukuje mieszkania zgodne z Twoim budżetem i terminem.' },
  { ...englishAgents[1], name: 'Przewodnik najmu', task: 'Koordynuj przekazanie', detail: 'Porządkuje ustalenia, dokumenty i przekazanie kluczy.' },
  { ...englishAgents[2], name: 'Opiekun lokalu', task: 'Zachowaj historię', detail: 'Przenosi historię nieruchomości, chroniąc prywatne dane najmu.' },
];

function pathFor(index: number, total: number, step: number, height: number) {
  const y = index * step + height / 2;
  return `M0 ${total / 2} C68 ${total / 2} 52 ${y} 120 ${y}`;
}

export default function AgentRelay({
  agents: configuredAgents,
  locale = 'en',
  label = 'ONLO · ROUTER',
  spacing = 10,
  duration = 720,
  showTasks = true,
  onChange,
}: {
  agents?: RelayAgent[];
  locale?: 'en' | 'pl';
  label?: string;
  spacing?: number;
  duration?: number;
  showTasks?: boolean;
  onChange?: (agentId: string) => void;
}) {
  const agents = configuredAgents ?? (locale === 'pl' ? polishAgents : englishAgents);
  const [selectedId, setSelectedId] = useState(agents[0]?.id);
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const pulse = useRef<SVGGElement>(null);
  const hub = useRef<SVGSVGElement>(null);
  const target = useRef<HTMLSpanElement>(null);
  const selected = agents.find((agent) => agent.id === selectedId) ?? agents[0];
  const itemHeight = showTasks ? 56 : 46;
  const gap = Math.max(0, spacing);
  const step = itemHeight + gap;
  const total = agents.length * step - gap;
  const selectedIndex = selected ? agents.indexOf(selected) : -1;

  useEffect(() => {
    if (!selected || !pulse.current || !hub.current || !target.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ms = Math.max(100, duration);
    const trails = Array.from(pulse.current.children).map((path, index) => {
      const length = pulseSegments[index];
      return path.animate(
        [
          { strokeDashoffset: String(0.08 + length), opacity: 0 },
          { strokeDashoffset: String(length - 0.31), opacity: 1, offset: 0.26 },
          { strokeDashoffset: String(length - 0.94), opacity: 1, offset: 0.72 },
          { strokeDashoffset: String(length - 1.42), opacity: 0 },
        ],
        { duration: ms, easing: 'cubic-bezier(.36,0,.26,1)' },
      );
    });
    const spin = hub.current.animate(
      [{ transform: 'rotate(0deg)' }, { transform: 'rotate(45deg)' }],
      { duration: ms * 0.84, easing: 'cubic-bezier(.2,.82,.22,1)' },
    );
    const arrival = target.current.animate(
      [
        { transform: 'scale(1)' },
        { transform: 'scale(.9)', offset: 0.28 },
        { transform: 'scale(1.09)', offset: 0.58 },
        { transform: 'scale(1)' },
      ],
      { delay: ms * 0.5, duration: ms * 0.63 },
    );
    return () => [...trails, spin, arrival].forEach((animation) => animation.cancel());
  }, [selectedId, duration, selected]);

  if (!agents.length || !selected) return null;
  const activePath = pathFor(selectedIndex, total, step, itemHeight);
  const choose = (agent: RelayAgent) => {
    setSelectedId(agent.id);
    onChange?.(agent.id);
  };

  return (
    <div className="agent-relay" style={{ '--ar-tint': selected.color } as React.CSSProperties}>
      <div className="agent-relay__source" aria-hidden="true">
        <Brain ref={hub} className="agent-relay__brain" />
        <span className="agent-relay__label">{label}</span>
      </div>
      <svg className="agent-relay__wires" viewBox={`0 0 120 ${total}`} style={{ height: total }} preserveAspectRatio="none" aria-hidden="true">
        {agents.map((agent, index) => (
          <path key={agent.id} d={pathFor(index, total, step, itemHeight)} stroke="currentColor" opacity=".18" strokeWidth="1.4" vectorEffect="non-scaling-stroke" />
        ))}
        <g stroke="var(--ar-tint)" strokeWidth="1.6" strokeLinecap="round">
          <path d={activePath} opacity=".82" vectorEffect="non-scaling-stroke" />
          <g ref={pulse}>
            {pulseSegments.map((length, index) => (
              <path key={length} d={activePath} pathLength="1" stroke={index === 3 ? 'white' : undefined} strokeOpacity={index === 3 ? 0.9 : 0.34 + index * 0.25} strokeWidth={4 - index * 0.62} strokeDasharray={`${length} 2`} strokeDashoffset=".45" opacity="0" vectorEffect="non-scaling-stroke" />
            ))}
          </g>
        </g>
      </svg>
      <div className="agent-relay__list" role="radiogroup" aria-label={locale === 'pl' ? 'Wybierz agenta Relok8' : 'Choose a Relok8 agent'} style={{ gap }}>
        {agents.map((agent, index) => {
          const Icon = agent.icon;
          const active = selectedId === agent.id;
          return (
            <button
              key={agent.id}
              ref={(node) => { refs.current[index] = node; }}
              type="button"
              role="radio"
              aria-checked={active}
              tabIndex={active ? 0 : -1}
              className="agent-relay__option"
              style={{ '--ar-tint': agent.color, height: itemHeight } as React.CSSProperties}
              onClick={() => choose(agent)}
              onKeyDown={(event) => {
                const keys = ['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft', 'Home', 'End'];
                if (!keys.includes(event.key)) return;
                event.preventDefault();
                const delta = keys.indexOf(event.key) < 2 ? 1 : -1;
                const next = event.key === 'Home' ? 0 : event.key === 'End' ? agents.length - 1 : (index + delta + agents.length) % agents.length;
                refs.current[next]?.focus();
                choose(agents[next]);
              }}
            >
              <span className="agent-relay__mark" ref={active ? target : undefined}><Icon aria-hidden className="h-[18px] w-[18px]" /></span>
              <span className="agent-relay__text">{agent.name}{showTasks && <span className="agent-relay__task">{agent.task}</span>}</span>
              <span className="agent-relay__indicator" aria-hidden="true" />
            </button>
          );
        })}
      </div>
      <p className="agent-relay__detail" aria-live="polite">{selected.detail}</p>
      <div className="agent-relay__footer"><span><Workflow aria-hidden className="h-3.5 w-3.5" /> {locale === 'pl' ? 'PRZEPŁYW ZADAŃ' : 'ROUTED WORKFLOW'}</span><span>{selected.task}</span></div>
    </div>
  );
}
