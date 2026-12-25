import { memo, useId } from 'react';

// In this projection the floor is a 200 × 200 square. Moving both axes
// back by one unit raises a surface one unit without shifting it sideways.
type BlockProps = {
  x: number;
  y: number;
  w: number;
  d: number;
  h: number;
  z?: number;
  top?: string;
  left?: string;
  right?: string;
};

function Block({ x, y, w, d, h, z = 0, top = '#f6f7ff', left = '#aaace2', right = '#787cca' }: BlockProps) {
  return (
    <g transform={`translate(${x - z} ${y - z})`}>
      <path d={`M0 ${d}h${w}l${-h} ${-h}h${-w}Z`} fill={left} />
      <path d={`M${w} 0v${d}l${-h} ${-h}v${-d}Z`} fill={right} />
      <rect x={-h} y={-h} width={w} height={d} fill={top} />
    </g>
  );
}

function Facade({ glass }: { glass: string }) {
  return (
    <>
      <Block x={0} y={0} w={200} d={6} h={10} />
      <Block x={0} y={0} w={18} d={6} h={47} />
      <Block x={80} y={0} w={48} d={6} h={47} />
      <Block x={186} y={0} w={14} d={6} h={47} />
      {[18, 128].map((x) => (
        <g key={x}>
          <Block x={x} y={1} w={x === 18 ? 62 : 58} d={2} h={34} z={10} left={glass} />
          {[18, 39].map((offset) => (
            <Block key={offset} x={x + offset} y={2} w={1.7} d={2} h={34} z={10} />
          ))}
        </g>
      ))}
      <Block x={0} y={0} w={200} d={6} h={4} z={43} />
    </>
  );
}

export const ApartmentModel = memo(function ApartmentModel() {
  const id = useId();
  const glass = `url(#${id}-glass)`;
  return (
    <g transform="matrix(1 .5 -1 .5 245 -100)" stroke="#6265ad" strokeWidth=".55" strokeLinejoin="round">
      <defs>
        <linearGradient id={id + '-glass'} x1="0" x2="1" y1="0" y2="1">
          <stop stopColor="#989de7" />
          <stop offset=".6" stopColor="#d2ebff" />
          <stop offset="1" stopColor="#f4fbff" />
        </linearGradient>
        <pattern id={id + '-floor'} width="24" height="48" patternUnits="userSpaceOnUse">
          <rect width="24" height="48" fill="#dbdcfa" stroke="none" />
          <path d="M0 0V48M12 0V48M0 1H12M12 26H24" stroke="#bdbfea" strokeWidth=".8" />
        </pattern>
      </defs>
      <rect width={200} height={200} fill={`url(#${id}-floor)`} />
      <Facade glass={glass} />
      <g transform="matrix(0 1 1 0 0 0)">
        <Facade glass={glass} />
      </g>
      <path d="M6 6H200V10H10V200H6Z M106 6H112V106H200V112H106Z" fill="#6a69b0" opacity=".35" stroke="none" />
      {/* Kitchen cabinets, hob and breakfast table. */}
      {[0, 1, 2, 3].map((i) => (
        <Block key={i} x={8 + i * 20} y={7} w={20} d={16} h={15} />
      ))}
      <Block x={8} y={7} w={81} d={17} h={2} z={15} />
      <rect x={2} y={-7} width={14} height={10} rx={1} fill="#777ab6" />
      <rect x={46} y={-7} width={14} height={10} rx={1} fill="#c6d3fc" />
      <Block x={7} y={9} w={16} d={17} h={34} right="#9397da" />
      <g fill="#9e9fe7">
        {[33, 72].map((x) => (
          <g key={x}>
            <Block x={x} y={55} w={13} d={13} h={10} top="#afb2ff" />
            <Block x={x} y={81} w={13} d={13} h={10} top="#afb2ff" />
          </g>
        ))}
        <Block x={48} y={58} w={21} d={24} h={13} />
        <rect x={30} y={33} width={32} height={45} rx={12} fill="#adade2" />
        <rect x={28} y={31} width={32} height={45} rx={12} fill="#fafaff" />
        <circle cx={44} cy={54} r={5} fill="#bbbcfc" />
      </g>
      {/* Bedroom. The opening in the front wall leads to the hall. */}
      <Block x={98} y={6} w={6} d={95} h={39} />
      <Block x={125} y={9} w={56} d={5} h={24} left="#8e8ed1" />
      <Block x={125} y={13} w={56} d={66} h={9} left="#898ad1" />
      <Block x={124} y={14} w={58} d={64} h={6} z={9} left="#c2c6fa" />
      <rect x={110} y={18} width={56} height={42} rx={1.5} fill="#bbbafa" />
      <path d="M110 25H166M110 28H166" stroke="#eeedff" strokeWidth="1.5" />
      {[107, 137].map((x) => (
        <rect key={x} x={x} y={-2} width={24} height={13} rx={3} fill="#fff" />
      ))}
      <Block x={106} y={10} w={13} d={14} h={13} />
      <Block x={98} y={96} w={17} d={6} h={32} />
      <Block x={144} y={96} w={56} d={6} h={32} />
      <path d="M115 96V68A28 28 0 0 1 143 96" fill="none" strokeDasharray="3 2" />
      {/* Lounge and entry. */}
      <rect x={32} y={117} width={78} height={67} rx={3} fill="#bcbdf1" stroke="#aaaede" />
      <rect x={35} y={120} width={72} height={61} rx={2} fill="none" stroke="#e0e2ff" />
      <Block x={17} y={114} w={29} d={71} h={9} top="#b3b3ff" />
      <Block x={17} y={114} w={7} d={71} h={20} top="#ceceff" />
      {[120, 140, 160].map((y) => (
        <Block key={y} x={24} y={y} w={23} d={19} h={5} z={9} top="#d8dbff" />
      ))}
      {[114, 179].map((y) => (
        <Block key={y} x={18} y={y} w={30} d={6} h={17} top="#e6e7ff" />
      ))}
      <circle cx={69} cy={147} r={16} fill="#767ac1" />
      <circle cx={63} cy={141} r={17} fill="#f3f5ff" />
      <path d="M57 136h10v7H57z" fill="#9292e3" />
      <Block x={112} y={124} w={14} d={53} h={11} top="#efefff" />
      <Block x={119} y={130} w={2} d={40} h={19} z={11} left="#64659e" right="#64659e" />
      <Block x={176} y={110} w={22} d={46} h={24} top="#e6e6ff" />
      <Block x={0} y={194} w={134} d={6} h={10} />
      <Block x={166} y={194} w={34} d={6} h={10} />
      <Block x={194} y={102} w={6} d={92} h={10} />
      <Block x={194} y={6} w={6} d={90} h={10} />
    </g>
  );
});
