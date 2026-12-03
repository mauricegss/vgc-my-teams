import { useMemo } from 'react';
import type { TeamData, Pokemon } from '../types';
import { getPokeIcon, displayNatureName, calculatePokemonTransitionCost, getNatureStatModifiers, buildTeamLabels } from '../utils';

interface CompareBuildCardProps {
  team: TeamData;
  label: string;
  poke: Pokemon;
  isReference: boolean;
  onSetReference: () => void;
  refPoke?: Pokemon;
}

const CompareBuildCard = ({
  team,
  label,
  poke,
  isReference,
  onSetReference,
  refPoke,
}: CompareBuildCardProps) => {
  const costTo = refPoke && !isReference ? calculatePokemonTransitionCost(refPoke, poke) : 0;
  const costFrom = refPoke && !isReference ? calculatePokemonTransitionCost(poke, refPoke) : 0;
  const { plus, minus } = getNatureStatModifiers(poke.nature);

  const isCheapTransition = !isReference && refPoke && (costTo <= 30 || costFrom <= 30);

  return (
    <div
      className={`rounded-xl p-2.5 flex flex-col gap-1.5 shadow-sm transition-colors border ${
        isReference
          ? 'bg-pink-950/20 border-pink-500/50 shadow-md shadow-pink-500/5'
          : isCheapTransition
          ? 'bg-slate-950/80 border-emerald-500/50 hover:border-emerald-400/80'
          : 'bg-slate-950/70 border-slate-800/90 hover:border-slate-700'
      }`}
    >
      {/* Unified Header: Sprite + Player Name & Item + Reference Action */}
      <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-800/60">
        <div className="flex items-center gap-2 min-w-0">
          <img
            src={getPokeIcon(poke.name)}
            alt={poke.name}
            className="w-7 h-7 object-contain shrink-0"
            onError={e => {
              e.currentTarget.src = 'https://r2.limitlesstcg.net/pokemon/gen9/unown.png';
            }}
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-xs text-slate-100 truncate" title={label}>{label}</span>
              {team.rental_code && (
                <span className="text-[9px] text-indigo-300 font-mono bg-indigo-900/30 px-1 py-0.2 rounded select-all truncate">
                  {team.rental_code}
                </span>
              )}
            </div>
            <div className="text-[10px] text-amber-300/90 font-medium truncate leading-tight">
              {poke.item ? `@ ${poke.item}` : 'Sem item'}
            </div>
          </div>
        </div>

        <div className="shrink-0">
          {isReference ? (
            <span className="text-[9px] bg-pink-600 text-white font-bold px-1.5 py-0.5 rounded leading-none">
              ⭐ Ref
            </span>
          ) : (
            <button
              onClick={onSetReference}
              className="text-[9px] bg-slate-800 hover:bg-slate-700 text-slate-300 px-1.5 py-0.5 rounded transition-colors cursor-pointer"
            >
              Definir Ref
            </button>
          )}
        </div>
      </div>

      {/* Ability & Nature */}
      <div className="grid grid-cols-2 gap-1 bg-slate-900/90 rounded-lg px-2 py-0.5 border border-slate-800/60 text-[9px]">
        <div className="min-w-0 truncate">
          <span className="text-[8px] uppercase tracking-wider font-bold text-slate-500 mr-1">
            Ab:
          </span>
          <span className="text-slate-300 font-medium">{poke.ability || '-'}</span>
        </div>
        <div className="min-w-0 truncate text-right">
          <span className="text-[8px] uppercase tracking-wider font-bold text-slate-500 mr-1">
            Nat:
          </span>
          <span className="text-indigo-300 font-medium">{displayNatureName(poke.nature)}</span>
        </div>
      </div>

      {/* EVs Grid with + for buffed and - for debuffed */}
      <div className="grid grid-cols-6 gap-1">
        {(['hp', 'atk', 'def', 'spa', 'spd', 'spe'] as const).map(stat => {
          const isPlus = plus === stat;
          const isMinus = minus === stat;
          const val = poke.evs[stat] || 0;

          return (
            <div
              key={stat}
              className={`rounded-md py-0.5 px-0.5 text-center border ${
                isPlus
                  ? 'bg-rose-950/40 border-rose-700/60'
                  : isMinus
                  ? 'bg-blue-950/40 border-blue-700/60'
                  : val > 0
                  ? 'bg-slate-900/90 border-slate-700/70'
                  : 'bg-slate-900/40 border-slate-800/40'
              }`}
            >
              <div
                className={`text-[7px] uppercase font-bold leading-none ${
                  isPlus ? 'text-rose-400' : isMinus ? 'text-blue-400' : 'text-slate-500'
                }`}
              >
                {stat}
              </div>
              <div
                className={`text-[9px] font-mono leading-tight mt-0.5 font-bold ${
                  isPlus
                    ? 'text-rose-300'
                    : isMinus
                    ? 'text-blue-300'
                    : val > 0
                    ? 'text-slate-200'
                    : 'text-slate-600'
                }`}
              >
                {val}
                {isPlus ? '+' : isMinus ? '-' : ''}
              </div>
            </div>
          );
        })}
      </div>

      {/* Moves Grid */}
      <div className="grid grid-cols-2 gap-1 pt-1 border-t border-slate-800/60">
        {poke.moves.map((move, midx) => (
          <div
            key={midx}
            className="bg-slate-900/90 border border-slate-800/80 rounded px-1.5 py-0.5 text-[9px] text-slate-200 font-medium truncate text-center"
            title={move}
          >
            {move || '-'}
          </div>
        ))}
      </div>

      {/* Transition Signaling */}
      {!isReference && refPoke && (
        <div className="pt-1 border-t border-slate-800/60 flex items-center justify-between text-[9px]">
          <div className="flex items-center gap-1">
            {isCheapTransition ? (
              <span className="text-emerald-400 font-bold flex items-center gap-0.5">
                <span>⚡</span>
                <span>≤30 VP</span>
              </span>
            ) : (
              <span className="text-slate-500">Transição:</span>
            )}
          </div>
          <div className="flex gap-2 font-mono text-[9px]">
            <span className={costTo <= 30 ? 'text-emerald-400 font-bold' : 'text-slate-400'}>
              → {costTo} VP
            </span>
            <span className="text-slate-600">|</span>
            <span className={costFrom <= 30 ? 'text-emerald-400 font-bold' : 'text-slate-400'}>
              ← {costFrom} VP
            </span>
          </div>
        </div>
      )}

      {isReference && (
        <div className="pt-1 border-t border-pink-900/40 text-[9px] text-pink-300 text-center font-semibold">
          ⭐ Build de Referência para cálculo
        </div>
      )}
    </div>
  );
};

interface CompareTeamsModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeTeams: TeamData[];
  pokemonFrequencies: { name: string; count: number; variations: number }[];
  comparePokemon: string;
  setComparePokemon: (name: string) => void;
  compareReferenceTeam: string;
  setCompareReferenceTeam: (name: string) => void;
}

const CompareTeamsModal = ({
  isOpen,
  onClose,
  activeTeams,
  pokemonFrequencies,
  comparePokemon,
  setComparePokemon,
  compareReferenceTeam,
  setCompareReferenceTeam,
}: CompareTeamsModalProps) => {
  const activeComparePokemon = useMemo(() => {
    return comparePokemon || (pokemonFrequencies.length > 0 ? pokemonFrequencies[0].name : '');
  }, [comparePokemon, pokemonFrequencies]);

  const activeReferenceTeam = useMemo(() => {
    if (compareReferenceTeam) return compareReferenceTeam;
    if (!activeComparePokemon) return '';
    const firstTeam = activeTeams.find(t => t.team.some(p => p.name === activeComparePokemon));
    return firstTeam ? firstTeam.id : '';
  }, [compareReferenceTeam, activeComparePokemon, activeTeams]);

  const teamsWithComparePokemon = useMemo(() => {
    if (!activeComparePokemon) return [];
    return activeTeams.filter(t => t.team.some(p => p.name === activeComparePokemon));
  }, [activeTeams, activeComparePokemon]);

  const teamLabels = useMemo(() => buildTeamLabels(activeTeams), [activeTeams]);

  if (!isOpen) return null;

  const builds = teamsWithComparePokemon.map(t => {
    const poke = t.team.find(p => p.name === activeComparePokemon)!;
    return { team: t, poke };
  });
  const refBuild = builds.find(b => b.team.id === activeReferenceTeam);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-md" onClick={onClose}></div>
      
      <div className="relative glass w-full max-w-6xl rounded-2xl shadow-2xl p-4 sm:p-5 flex flex-col border border-slate-700/60 bg-slate-900/95 max-h-[95vh]">
        
        {/* Compact Header & Selector in a Single Row */}
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-800 shrink-0 flex-wrap sm:flex-nowrap">
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-lg">⚖️</span>
            <h2 className="text-base font-bold text-slate-100 whitespace-nowrap">
              Análise Comparativa
            </h2>
          </div>

          <div className="flex items-center gap-2 flex-1 min-w-[220px] max-w-md">
            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider shrink-0">
              Pokémon:
            </label>
            <select
              value={activeComparePokemon}
              onChange={e => {
                setComparePokemon(e.target.value);
                setCompareReferenceTeam('');
              }}
              className="w-full bg-slate-950 border border-slate-700/80 focus:border-pink-500 rounded-lg px-2.5 py-1 text-xs text-slate-100 font-semibold focus:outline-none transition-colors"
            >
              <option value="">Selecione um Pokémon...</option>
              {pokemonFrequencies.map(f => (
                <option key={f.name} value={f.name}>
                  {f.name} ({f.count} times • {f.variations} {f.variations === 1 ? 'variação' : 'variações'})
                </option>
              ))}
            </select>
          </div>

          {refBuild && (
            <div className="flex items-center gap-1.5 shrink-0 bg-pink-950/30 border border-pink-700/40 rounded-lg px-2.5 py-1">
              <span className="text-[10px] text-pink-400 font-bold uppercase">Ref:</span>
              <span className="text-xs text-slate-200 font-semibold">{refBuild ? (teamLabels.get(refBuild.team.id) || refBuild.team.player_name) : ''}</span>
            </div>
          )}

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg border border-slate-800 bg-slate-950 text-slate-300">
              {builds.length} {builds.length === 1 ? 'build' : 'builds'}
            </span>

            <button
              onClick={onClose}
              className="w-7 h-7 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center font-bold text-sm transition-colors cursor-pointer"
              title="Fechar"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Content Body: 3x2 Grid of Pokémon Builds */}
        <div className="py-3">
          {activeComparePokemon ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {builds.map(({ team, poke }) => (
                <CompareBuildCard
                  key={team.id}
                  team={team}
                  label={teamLabels.get(team.id) || team.player_name}
                  poke={poke}
                  isReference={team.id === activeReferenceTeam}
                  onSetReference={() => setCompareReferenceTeam(team.id)}
                  refPoke={refBuild?.poke}
                />
              ))}
            </div>
          ) : (
            <div className="bg-slate-950/40 border border-dashed border-slate-800 rounded-xl p-8 text-center text-xs text-slate-400 flex flex-col items-center justify-center min-h-[220px]">
              <span className="text-2xl mb-1">⚖️</span>
              <p className="font-semibold text-slate-300">Nenhum Pokémon selecionado.</p>
              <p className="text-[10px] text-slate-500 mt-0.5">Escolha um Pokémon no menu acima para comparar as builds.</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-between items-center pt-2.5 border-t border-slate-800 shrink-0">
          <span className="text-[11px] text-slate-400 flex items-center gap-1">
            <span>⚡</span>
            <span>Transições com custo ≤ 30 VP são consideradas compatíveis entre times.</span>
          </span>

          <button
            onClick={onClose}
            className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold px-5 py-1.5 rounded-xl transition-all cursor-pointer"
          >
            Fechar
          </button>
        </div>

      </div>
    </div>
  );
};

export default CompareTeamsModal;
