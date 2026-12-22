import { useMemo } from 'react';
import type { TeamData, Pokemon } from '../types';
import { getPokeIcon, displayNatureName, calculatePokemonTransitionCost, getNatureStatModifiers, buildTeamLabels } from '../utils';
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  BoltIcon,
  CloseIcon,
  CompareIcon,
  StarIcon,
} from './icons';

interface CompareBuildCardProps {
  team: TeamData;
  label: string;
  poke: Pokemon;
  isReference: boolean;
  onSetReference: () => void;
  refPoke?: Pokemon;
}

const STATS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'] as const;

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
  const nature = displayNatureName(poke.nature);

  const isCheapTransition = !isReference && refPoke && (costTo <= 30 || costFrom <= 30);

  const cardTone = isReference
    ? 'border-accent/50 bg-ink-850'
    : isCheapTransition
      ? 'border-ok/45 bg-ink-850'
      : 'border-ink-700 bg-ink-850 hover:border-ink-600';

  return (
    <article className={`flex flex-col gap-1.5 rounded-lg border p-2.5 transition-colors ${cardTone}`}>
      <div className="flex items-center justify-between gap-2 border-b border-ink-700/60 pb-1.5">
        <div className="flex min-w-0 items-center gap-2">
          <img
            src={getPokeIcon(poke.name)}
            alt={poke.name}
            className="h-8 w-8 shrink-0 object-contain"
            onError={e => {
              e.currentTarget.src = 'https://r2.limitlesstcg.net/pokemon/gen9/unown.png';
            }}
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="truncate text-xs font-semibold text-paper" title={label}>{label}</span>
              {team.rental_code && (
                <span
                  className="max-w-[88px] shrink-0 truncate rounded-sm border border-link/25 bg-link/10 px-1 py-0.5 font-mono text-[10px] leading-none text-link select-all"
                  title={team.rental_code}
                >
                  {team.rental_code}
                </span>
              )}
            </div>
            <div className="mt-0.5 truncate text-[10px] font-medium text-accent-soft">
              {poke.item ? `@ ${poke.item}` : 'Sem item'}
            </div>
          </div>
        </div>

        <div className="shrink-0">
          {isReference ? (
            <span className="inline-flex items-center gap-1 rounded-md border border-accent/40 bg-accent/15 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-accent">
              <StarIcon filled className="h-3 w-3" />
              Referência
            </span>
          ) : (
            <button
              type="button"
              onClick={onSetReference}
              className="inline-flex h-7 cursor-pointer items-center rounded-md border border-ink-600 bg-ink-900 px-2 text-[10px] font-medium text-paper-dim transition-colors hover:border-accent/50 hover:text-accent"
            >
              Definir ref.
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-1 rounded-md bg-ink-900/70 px-2 py-1 text-[10px]">
        <div className="min-w-0 truncate" title={poke.ability || '-'}>
          <span className="mr-1 text-[9px] font-medium text-muted">Hab.</span>
          <span className="font-medium text-paper-dim">{poke.ability || '-'}</span>
        </div>
        <div className="min-w-0 truncate text-right" title={nature}>
          <span className="mr-1 text-[9px] font-medium text-muted">Nat.</span>
          <span className="font-medium text-raise">{nature}</span>
        </div>
      </div>

      <div className="grid grid-cols-6 gap-1">
        {STATS.map(stat => {
          const isPlus = plus === stat;
          const isMinus = minus === stat;
          const val = poke.evs[stat] || 0;

          return (
            <div
              key={stat}
              className={`rounded-sm py-0.5 text-center ${
                isPlus
                  ? 'bg-raise/15'
                  : isMinus
                    ? 'bg-lower/15'
                    : val > 0
                      ? 'bg-ink-900'
                      : 'bg-ink-900/40'
              }`}
            >
              <div
                className={`text-[8px] font-medium leading-none ${
                  isPlus ? 'text-raise' : isMinus ? 'text-lower' : 'text-muted'
                }`}
              >
                {stat}
              </div>
              <div
                className={`mt-0.5 font-mono text-[9px] font-semibold leading-tight tabular-nums ${
                  isPlus
                    ? 'text-raise'
                    : isMinus
                      ? 'text-lower'
                      : val > 0
                        ? 'text-paper-dim'
                        : 'text-faint'
                }`}
              >
                {val}
                {isPlus ? '+' : isMinus ? '-' : ''}
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-1 border-t border-ink-700/60 pt-1.5">
        {[0, 1, 2, 3].map(slot => (
          <div
            key={slot}
            title={poke.moves[slot] || ''}
            className="truncate rounded-sm bg-ink-900/70 px-1.5 py-0.5 text-center text-[10px] font-medium leading-tight text-paper-dim"
          >
            {poke.moves[slot] || '-'}
          </div>
        ))}
      </div>

      {!isReference && refPoke && (
        <div className="flex items-center justify-between gap-2 border-t border-ink-700/60 pt-1.5 text-[10px]">
          <div className="flex items-center gap-1">
            {isCheapTransition ? (
              <span className="inline-flex items-center gap-1 font-semibold text-ok">
                <BoltIcon className="h-3 w-3" />
                Custo até 30 VP
              </span>
            ) : (
              <span className="text-muted">Transição</span>
            )}
          </div>
          <div className="flex items-center gap-1.5 font-mono tabular-nums">
            <span className={costTo <= 30 ? 'inline-flex items-center gap-1 font-semibold text-ok' : 'inline-flex items-center gap-1 text-muted'}>
              <ArrowRightIcon className="h-3 w-3" />
              {costTo} VP
            </span>
            <span className="text-faint">/</span>
            <span className={costFrom <= 30 ? 'inline-flex items-center gap-1 font-semibold text-ok' : 'inline-flex items-center gap-1 text-muted'}>
              <ArrowLeftIcon className="h-3 w-3" />
              {costFrom} VP
            </span>
          </div>
        </div>
      )}

      {isReference && (
        <div className="border-t border-accent/25 pt-1.5 text-center text-[10px] font-medium text-accent">
          Build de referência para o cálculo
        </div>
      )}
    </article>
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4">
      <div className="absolute inset-0 bg-black/75" onClick={onClose}></div>

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="compare-title"
        className="relative flex max-h-[calc(100dvh-1rem)] w-full max-w-6xl flex-col overflow-hidden rounded-xl border border-ink-700 bg-ink-900 sm:max-h-[90dvh]"
      >
        <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-ink-700/70 p-3 sm:gap-3 sm:p-4">
          <div className="flex shrink-0 items-center gap-2">
            <CompareIcon className="h-4 w-4 text-accent" />
            <h2 id="compare-title" className="whitespace-nowrap text-base font-semibold text-paper">
              Análise comparativa
            </h2>
          </div>

          <div className="flex min-w-[200px] flex-1 items-center gap-2 sm:max-w-md">
            <label htmlFor="compare-pokemon" className="shrink-0 text-[11px] font-medium text-paper-dim">
              Pokémon
            </label>
            <select
              id="compare-pokemon"
              value={activeComparePokemon}
              onChange={e => {
                setComparePokemon(e.target.value);
                setCompareReferenceTeam('');
              }}
              className="h-10 min-w-0 flex-1 cursor-pointer rounded-md border border-ink-700 bg-ink-950 px-2.5 text-base text-paper outline-none transition-colors focus:border-accent sm:h-9 sm:text-xs"
            >
              <option value="">Selecione um Pokémon...</option>
              {pokemonFrequencies.map(f => (
                <option key={f.name} value={f.name}>
                  {f.name} ({f.count} times, {f.variations} {f.variations === 1 ? 'variação' : 'variações'})
                </option>
              ))}
            </select>
          </div>

          {refBuild && (
            <div className="flex min-w-0 shrink items-center gap-1.5 rounded-md border border-accent/40 bg-accent/10 px-2 py-1">
              <StarIcon filled className="h-3 w-3 shrink-0 text-accent" />
              <span className="shrink-0 text-[10px] font-medium text-accent">Ref.</span>
              <span className="truncate text-xs font-semibold text-paper">
                {teamLabels.get(refBuild.team.id) || refBuild.team.player_name}
              </span>
            </div>
          )}

          <div className="ml-auto flex shrink-0 items-center gap-2">
            <span className="rounded-md border border-ink-700 bg-ink-850 px-2 py-1 text-[11px] font-medium text-muted">
              {builds.length} {builds.length === 1 ? 'build' : 'builds'}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="icon-btn h-9 w-9"
              title="Fechar"
              aria-label="Fechar"
            >
              <CloseIcon className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="custom-scrollbar min-h-0 flex-1 overflow-y-auto p-3 sm:p-4">
          {activeComparePokemon ? (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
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
            <div className="flex min-h-[180px] flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-ink-700 bg-ink-950/40 p-6 text-center">
              <CompareIcon className="h-6 w-6 text-faint" />
              <p className="text-xs font-medium text-paper-dim">Nenhum Pokémon selecionado.</p>
              <p className="text-[11px] text-muted">
                Escolha um Pokémon no menu acima para comparar as builds.
              </p>
            </div>
          )}
        </div>

        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-ink-700/70 p-3 sm:px-4">
          <span className="inline-flex items-center gap-1.5 text-[11px] leading-snug text-muted">
            <BoltIcon className="h-3.5 w-3.5 shrink-0 text-accent" />
            <span>Transições com custo de até 30 VP são compatíveis entre times.</span>
          </span>

          <button
            type="button"
            onClick={onClose}
            className="h-10 cursor-pointer rounded-md border border-ink-600 px-3.5 text-xs font-semibold text-paper-dim transition-colors hover:bg-ink-800 hover:text-paper sm:h-9"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};

export default CompareTeamsModal;
