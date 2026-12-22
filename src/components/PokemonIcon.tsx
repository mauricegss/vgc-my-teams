import React, { useEffect } from 'react';
import { getPokeIcon, displayNatureName } from '../utils';

interface PokemonIconProps {
  poke: { name: string; nature?: string };
  sharingMode?: 'identical' | 'copy' | null;
  sizeClass?: string;
  setActiveTooltip: React.Dispatch<React.SetStateAction<{
    name: string;
    nature?: string;
    sharingMode?: 'identical' | 'copy' | null;
    x: number;
    y: number;
  } | null>>;
}

const PokemonIcon = React.memo(({
  poke,
  sharingMode,
  sizeClass = 'h-6 w-6',
  setActiveTooltip
}: PokemonIconProps) => {
  const ringClass = sharingMode === 'identical'
    ? 'ring-2 ring-ok/80 bg-ok/15 rounded-full'
    : sharingMode === 'copy'
      ? 'ring-2 ring-warn/80 bg-warn/15 rounded-full'
      : '';

  const handleMouseEnter = (e: React.MouseEvent) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setActiveTooltip({
      name: poke.name,
      nature: poke.nature,
      sharingMode,
      x: rect.left + rect.width / 2,
      y: rect.top
    });
  };

  const handleMouseLeave = () => {
    setActiveTooltip(null);
  };

  useEffect(() => {
    return () => {
      setActiveTooltip(current => {
        if (
          current &&
          current.name === poke.name &&
          current.nature === poke.nature &&
          current.sharingMode === sharingMode
        ) {
          return null;
        }
        return current;
      });
    };
  }, [poke.name, poke.nature, sharingMode, setActiveTooltip]);

  return (
    <div
      className={`relative shrink-0 ${ringClass}`}
      title={poke.nature ? `${poke.name} (${displayNatureName(poke.nature)})` : poke.name}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <img
        src={getPokeIcon(poke.name)}
        alt={poke.name}
        className={`pointer-events-none object-contain ${sizeClass}`}
        onError={(e) => (e.currentTarget.src = 'https://r2.limitlesstcg.net/pokemon/gen9/unown.png')}
      />
    </div>
  );
});

PokemonIcon.displayName = 'PokemonIcon';

export default PokemonIcon;
