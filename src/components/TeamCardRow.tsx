import React from 'react';
import type { TeamData } from '../types';
import PokemonIcon from './PokemonIcon';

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
  return (
    <div className={`flex flex-col justify-between p-2 px-2 rounded-lg border transition-all w-full h-[65px] ${isExcluded
      ? 'opacity-40 bg-slate-950/20 border-slate-900 shadow-none'
      : isIsolated
        ? 'bg-amber-950/15 border-amber-500/30 hover:bg-amber-950/25 hover:border-amber-500/40 shadow-sm shadow-amber-500/5'
        : 'bg-indigo-950/15 border-indigo-900/20 hover:bg-indigo-950/30 hover:border-indigo-900/35'
      }`}>
      {/* Top Row: Player Name and Actions/Rental Code */}
      <div className="flex items-center justify-between gap-1 min-w-0">
        <span className="font-bold text-xs text-slate-200 truncate" title={label}>{label}</span>

        <div className="flex items-center gap-1 shrink-0 -mr-1">
          {team.rental_code && (
            <span className="text-[11px] text-indigo-300 font-mono bg-indigo-900/30 px-1 py-[2px] rounded select-all max-w-[95px] truncate leading-none" title={team.rental_code}>
              {team.rental_code}
            </span>
          )}
          <div className="flex items-center bg-slate-900/50 border border-slate-700/50 rounded px-0.5 py-[1px]" title="Quantidade de Pokémon que já tem no HOME">
            <input
              type="text"
              maxLength={1}
              value={team.home_count ?? 0}
              onChange={(e) => {
                const valStr = e.target.value.replace(/[^0-6]/g, '');
                let val = valStr ? parseInt(valStr[valStr.length - 1]) : 0;
                updateTeamHomeCount(team.id, val);
              }}
              onFocus={(e) => e.target.select()}
              className="w-3 text-[10px] text-center bg-transparent text-slate-200 focus:outline-none focus:text-indigo-400 font-mono"
              onClick={(e) => e.stopPropagation()}
            />
            <span className="text-[10px] text-slate-500 font-bold leading-none mx-[1px]">/</span>
            <span className="text-[11px] grayscale opacity-75 leading-none">🏠</span>
          </div>
        </div>
      </div>

      {/* Bottom Row: Pokémon Icons and Actions */}
      <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-800/30">
        <div className="flex gap-0.5 shrink-0">
          {team.team.map((p, i) => (
            <PokemonIcon key={i} poke={p} setActiveTooltip={setActiveTooltip} />
          ))}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setViewingTeam(team);
            }}
            className="text-[10px] p-0.5 rounded hover:bg-slate-800/80 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
            title="Visualizar time completo"
          >
            🔍
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              toggleExcludeTeam(team.id);
            }}
            className={`text-[9px] p-0.5 rounded hover:bg-slate-800/80 transition-colors cursor-pointer shrink-0 ${isExcluded ? 'text-red-400 hover:text-red-300' : 'text-slate-500 hover:text-slate-350'}`}
            title={isExcluded ? "Incluir time nos cálculos" : "Omitir time dos cálculos"}
          >
            {isExcluded ? '🙈' : '👁️'}
          </button>
        </div>
      </div>
    </div>
  );
});

TeamCardRow.displayName = 'TeamCardRow';

export default TeamCardRow;
