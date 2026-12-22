import React from 'react';
import { getPokeIcon } from '../utils';
import { CloseIcon, FrequencyIcon, MinusIcon, PlusIcon } from './icons';

interface FrequencyModalProps {
  isOpen: boolean;
  onClose: () => void;
  pokemonFrequencies: { name: string; count: number; variations: number }[];
  pokemonCopies: Record<string, number>;
  setPokemonCopies: React.Dispatch<React.SetStateAction<Record<string, number>>>;
}

const FrequencyModal = ({
  isOpen,
  onClose,
  pokemonFrequencies,
  pokemonCopies,
  setPokemonCopies
}: FrequencyModalProps) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4">
      <div className="absolute inset-0 bg-black/75" onClick={onClose}></div>

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="frequency-title"
        className="relative flex max-h-[calc(100dvh-1rem)] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-ink-700 bg-ink-900 sm:max-h-[85dvh]"
      >
        <div className="shrink-0 border-b border-ink-700/70 p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <FrequencyIcon className="h-4 w-4 shrink-0 text-accent" />
                <h2 id="frequency-title" className="text-base font-semibold text-paper">
                  Frequência e cópias
                </h2>
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
                Ajuste quantas cópias você tem de cada Pokémon. Com 2 cópias, dá para usar duas builds diferentes dele no mesmo trio sem custo de transição.
              </p>
            </div>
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

        <div className="custom-scrollbar min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
          {pokemonFrequencies.length === 0 ? (
            <p className="rounded-lg border border-dashed border-ink-700 bg-ink-950/40 p-6 text-center text-[11px] leading-relaxed text-muted">
              Nenhum Pokémon aparece em mais de um time ativo.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {pokemonFrequencies.map(({ name, count, variations }) => {
                const copies = pokemonCopies[name] || 1;
                return (
                  <div
                    key={name}
                    className={`flex items-center justify-between gap-2 rounded-lg border p-2 transition-colors ${
                      copies > 1 ? 'border-accent/40 bg-accent/10' : 'border-ink-700 bg-ink-850'
                    }`}
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-2">
                      <img
                        src={getPokeIcon(name)}
                        alt={name}
                        className="h-8 w-8 shrink-0 object-contain"
                        onError={e => {
                          e.currentTarget.src = 'https://r2.limitlesstcg.net/pokemon/gen9/unown.png';
                        }}
                      />
                      <div className="flex min-w-0 flex-col">
                        <span className="truncate text-xs font-semibold text-paper">{name}</span>
                        <span className="truncate text-[10px] text-muted">
                          {count} {count === 1 ? 'vez' : 'vezes'}, {variations} {variations === 1 ? 'variação' : 'variações'}
                        </span>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-0.5 rounded-md border border-ink-700 bg-ink-950 p-0.5 pl-2">
                      <span className="text-[10px] font-medium text-muted">Cópias</span>
                      <button
                        type="button"
                        onClick={() => {
                          const current = pokemonCopies[name] || 1;
                          if (current <= 1) return;
                          setPokemonCopies(prev => {
                            const next = { ...prev };
                            if (current === 2) {
                              delete next[name];
                            } else {
                              next[name] = current - 1;
                            }
                            return next;
                          });
                        }}
                        disabled={copies <= 1}
                        aria-label={`Diminuir cópias de ${name}`}
                        className="grid h-7 w-7 cursor-pointer place-items-center rounded-md text-muted transition-colors hover:bg-ink-800 hover:text-paper disabled:cursor-not-allowed disabled:opacity-35"
                      >
                        <MinusIcon className="h-3 w-3" />
                      </button>
                      <span
                        className={`w-4 text-center font-mono text-xs font-semibold tabular-nums ${
                          copies > 1 ? 'text-accent' : 'text-paper-dim'
                        }`}
                      >
                        {copies}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const current = pokemonCopies[name] || 1;
                          setPokemonCopies(prev => ({
                            ...prev,
                            [name]: current + 1
                          }));
                        }}
                        aria-label={`Aumentar cópias de ${name}`}
                        className="grid h-7 w-7 cursor-pointer place-items-center rounded-md text-muted transition-colors hover:bg-ink-800 hover:text-paper"
                      >
                        <PlusIcon className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex shrink-0 justify-end border-t border-ink-700/70 p-3 sm:px-5">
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

export default FrequencyModal;
