import React from 'react';
import type { TeamData } from '../types';
import PokemonIcon from './PokemonIcon';
import { EyeIcon, EyeOffIcon, HomeIcon, SearchIcon } from './icons';

interface TeamCardRowProps {
  team: TeamData;
  label: string;
  isExcluded: boolean;
  isIsolated: boolean;
  toggleExcludeTeam: (teamId: string) => void;
  setViewingTeam: (team: TeamData) => void;
  setActiveTooltip: React.Dispatch<React.SetStateAction<{
    name: string;
    nature?: string;
    sharingMode?: 'identical' | 'copy' | null;
    x: number;
    y: number;
  } | null>>;
  updateTeamHomeCount: (teamId: string, count: number) => void;
}

const TeamCardRow = React.memo(({
  team,
  label,
  isExcluded,
  isIsolated,
  toggleExcludeTeam,
  setViewingTeam,
  setActiveTooltip,
  updateTeamHomeCount
}: TeamCardRowProps) => {
  const cardTone = isExcluded
    ? 'border-ink-800 bg-ink-950/50 opacity-60'
    : isIsolated
      ? 'border-warn/35 bg-warn/10 hover:border-warn/55'
      : 'border-ink-700 bg-ink-850 hover:border-accent/40 hover:bg-ink-800';

  return (
    <div className={`flex min-h-[68px] w-full flex-col justify-between gap-1.5 rounded-lg border p-2 transition-colors ${cardTone}`}>
      <div className="flex min-w-0 items-center justify-between gap-1">
        <span className="truncate text-xs font-semibold text-paper" title={label}>{label}</span>

        <div className="flex shrink-0 items-center gap-1">
          {team.rental_code && (
            <span
              className="max-w-[92px] truncate rounded-sm border border-link/25 bg-link/10 px-1.5 py-0.5 font-mono text-[10px] leading-none text-link select-all"
              title={team.rental_code}
            >
              {team.rental_code}
            </span>
          )}
          <div
            className="flex items-center gap-0.5 rounded-md border border-ink-700 bg-ink-950 px-1 py-0.5"
            title="Quantidade de Pokémon que você já tem no HOME"
          >
            <input
              type="text"
              inputMode="numeric"
              maxLength={1}
              aria-label={`Pokémon já no HOME no time ${label}`}
              value={team.home_count ?? 0}
              onChange={(e) => {
                const valStr = e.target.value.replace(/[^0-6]/g, '');
                const val = valStr ? parseInt(valStr[valStr.length - 1]) : 0;
                updateTeamHomeCount(team.id, val);
              }}
              onFocus={(e) => e.target.select()}
              className="w-3 bg-transparent text-center font-mono text-[10px] font-semibold text-paper focus:outline-none focus:text-accent"
              onClick={(e) => e.stopPropagation()}
            />
            <span className="text-[10px] leading-none text-faint">/</span>
            <HomeIcon className="h-3 w-3 text-muted" />
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-ink-700/50 pt-1.5">
        <div className="flex min-w-0 shrink gap-0.5">
          {team.team.map((p, i) => (
            <PokemonIcon
              key={i}
              poke={p}
              sizeClass="h-5 w-5 shrink-0 sm:h-6 sm:w-6 lg:h-5 lg:w-5 xl:h-6 xl:w-6"
              setActiveTooltip={setActiveTooltip}
            />
          ))}
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setViewingTeam(team);
            }}
            className="grid h-7 w-7 cursor-pointer place-items-center rounded-md text-muted transition-colors hover:bg-ink-700 hover:text-paper"
            title="Visualizar time completo"
            aria-label={`Visualizar time ${label}`}
          >
            <SearchIcon className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleExcludeTeam(team.id);
            }}
            className={`grid h-7 w-7 cursor-pointer place-items-center rounded-md transition-colors ${
              isExcluded
                ? 'text-danger hover:bg-danger/10 hover:text-danger'
                : 'text-muted hover:bg-ink-700 hover:text-paper'
            }`}
            title={isExcluded ? 'Incluir time nos cálculos' : 'Omitir time dos cálculos'}
            aria-label={isExcluded ? `Incluir time ${label} nos cálculos` : `Omitir time ${label} dos cálculos`}
            aria-pressed={isExcluded}
          >
            {isExcluded ? <EyeOffIcon className="h-3.5 w-3.5" /> : <EyeIcon className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>
    </div>
  );
});

TeamCardRow.displayName = 'TeamCardRow';

export default TeamCardRow;
