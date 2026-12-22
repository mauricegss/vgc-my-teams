import type { Pokemon } from '../types';
import { displayNatureName, getNatureStatModifiers, getPokeIcon } from '../utils';

interface PokemonCardProps {
  poke: Pokemon;
}

const STATS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'] as const;

/**
 * Card de um Pokémon: sprite, nome e item; barra de habilidade e natureza;
 * grade de EVs colorida pela natureza (dourado = aumentado, azul = diminuído)
 * e os quatro movimentos em 2×2. Compacto para caber em duas colunas no mobile.
 */
const PokemonCard = ({ poke }: PokemonCardProps) => {
  const { plus, minus } = getNatureStatModifiers(poke.nature);
  const nature = displayNatureName(poke.nature);

  return (
    <article className="flex flex-col gap-1.5 rounded-lg border border-ink-700 bg-ink-850 p-2 transition-colors hover:border-ink-600 sm:gap-2 sm:p-2.5">
      <div className="flex items-center gap-2">
        <img
          src={getPokeIcon(poke.name)}
          alt={poke.name}
          className="h-9 w-9 shrink-0 object-contain sm:h-10 sm:w-10"
          onError={e => {
            e.currentTarget.src = 'https://r2.limitlesstcg.net/pokemon/gen9/unown.png';
          }}
        />
        <div className="min-w-0 flex-1">
          <div
            className="truncate text-[12px] font-semibold leading-tight text-paper"
            title={poke.name}
          >
            {poke.name || '???'}
          </div>
          <div
            className="mt-0.5 truncate text-xs font-medium leading-tight text-accent-soft"
            title={poke.item ? `@ ${poke.item}` : 'Sem item'}
          >
            {poke.item ? `@ ${poke.item}` : 'Sem item'}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-0.5 rounded-md bg-ink-900/70 px-1.5 py-1 text-xs sm:grid-cols-2 sm:gap-1">
        <div className="min-w-0 truncate" title={poke.ability || '-'}>
          <span className="mr-1 font-medium text-muted">Hab.</span>
          <span className="font-medium text-paper-dim">{poke.ability || '-'}</span>
        </div>
        <div className="min-w-0 truncate sm:text-right" title={nature}>
          <span className="mr-1 font-medium text-muted">Nat.</span>
          <span className="font-medium text-raise">{nature}</span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-1 sm:grid-cols-6">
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
                className={`text-xs font-medium leading-none ${
                  isPlus ? 'text-raise' : isMinus ? 'text-lower' : 'text-muted'
                }`}
              >
                {stat}
              </div>
              <div
                className={`mt-0.5 font-mono text-xs font-semibold leading-tight tabular-nums sm:text-xs ${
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
            className="truncate rounded-sm bg-ink-900/70 px-1 py-0.5 text-center text-xs font-medium leading-tight text-paper-dim sm:px-1.5 sm:py-1 sm:text-xs"
          >
            {poke.moves[slot] || '-'}
          </div>
        ))}
      </div>
    </article>
  );
};

export default PokemonCard;
