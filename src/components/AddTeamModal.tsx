import { useState, useMemo } from 'react';
import { parsePokepaste, getPokeIcon, displayNatureName, getNatureStatModifiers } from '../utils';

interface AddTeamModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (name: string, paste: string, rentalCode: string) => Promise<string | null>;
}

const AddTeamModal = ({ isOpen, onClose, onSave }: AddTeamModalProps) => {
  const [newTeamName, setNewTeamName] = useState('');
  const [newRentalCode, setNewRentalCode] = useState('');
  const [pasteInput, setPasteInput] = useState('');
  const [pasteError, setPasteError] = useState('');
  const [isSavingTeam, setIsSavingTeam] = useState(false);

  const parsedPasteTeam = useMemo(() => parsePokepaste(pasteInput), [pasteInput]);

  if (!isOpen) return null;

  const handleSave = async () => {
    if (isSavingTeam) return;
    const name = newTeamName.trim();
    if (!name) {
      setPasteError('Informe um nome para identificar o time.');
      return;
    }
    if (parsedPasteTeam.length !== 6) {
      setPasteError(`Cole um Pokepaste com 6 Pokemon. Encontrei ${parsedPasteTeam.length}.`);
      return;
    }

    setIsSavingTeam(true);
    setPasteError('');
    try {
      const errorMsg = await onSave(name, pasteInput, newRentalCode);
      if (errorMsg) {
        setPasteError(errorMsg);
      } else {
        setNewTeamName('');
        setNewRentalCode('');
        setPasteInput('');
        onClose();
      }
    } catch (err) {
      setPasteError(err instanceof Error ? err.message : 'Erro desconhecido ao salvar.');
    } finally {
      setIsSavingTeam(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-md" onClick={onClose}></div>
      
      <div className="relative glass w-full max-w-6xl rounded-2xl shadow-2xl p-4 sm:p-5 flex flex-col border border-slate-700/60 bg-slate-900/95">
        
        {/* Header & Form Bar */}
        <div className="flex flex-col gap-2 pb-3 border-b border-slate-800 shrink-0">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <span className="text-lg">➕</span>
              <h2 className="text-base sm:text-lg font-bold text-slate-100">
                Importar / Criar Time
              </h2>
            </div>

            <button
              onClick={onClose}
              className="w-7 h-7 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center font-bold text-sm transition-colors cursor-pointer"
              title="Fechar"
            >
              ✕
            </button>
          </div>

          {/* Form Inputs */}
          <div className="flex items-center gap-3 bg-slate-950/70 border border-slate-800/90 rounded-xl px-3 py-2 flex-wrap sm:flex-nowrap">
            <div className="flex items-center gap-2 flex-1 min-w-[200px]">
              <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider shrink-0">
                Nome:
              </label>
              <input
                type="text"
                value={newTeamName}
                onChange={e => {
                  setNewTeamName(e.target.value);
                  if (pasteError) setPasteError('');
                }}
                placeholder="Ex: Wolfe Glick"
                className="w-full bg-slate-900 border border-slate-700/80 focus:border-blue-500 rounded-lg px-2.5 py-1 text-xs text-slate-100 font-semibold focus:outline-none transition-colors"
              />
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider shrink-0">
                Rental:
              </label>
              <input
                type="text"
                value={newRentalCode}
                onChange={e => setNewRentalCode(e.target.value.toUpperCase())}
                placeholder="Ex: H7HM18T977"
                className="w-36 bg-slate-900 border border-slate-700/80 focus:border-blue-500 rounded px-2 py-1 text-xs font-mono text-indigo-300 focus:outline-none transition-colors uppercase tracking-wider"
              />
            </div>

            <div className="shrink-0">
              <span
                className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border flex items-center gap-1 leading-none ${
                  parsedPasteTeam.length === 6
                    ? 'text-emerald-400 bg-emerald-950/40 border-emerald-700/50'
                    : 'text-slate-400 bg-slate-900/80 border-slate-800'
                }`}
              >
                <span>{parsedPasteTeam.length === 6 ? '✓' : '⚠️'}</span>
                <span>{parsedPasteTeam.length}/6 Pokémon</span>
              </span>
            </div>
          </div>
        </div>

        {/* Content Body: 6 Pokémon Cards (Left) + Pokepaste Textarea (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-3.5 py-3 items-stretch">
          
          {/* Left Column: 6 Pokémon Cards in 3x2 grid */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Preview dos Pokémon ({parsedPasteTeam.length}/6)
              </span>
              <span className="text-[10px] text-slate-500">Preview dinâmico</span>
            </div>

            {parsedPasteTeam.length === 0 ? (
              <div className="bg-slate-950/40 border border-dashed border-slate-800 rounded-xl p-8 text-center text-xs text-slate-400 flex flex-col items-center justify-center min-h-[280px]">
                <span className="text-2xl mb-1">📋</span>
                <p className="font-semibold text-slate-300">Cole o texto do Pokepaste ao lado para ver o preview da equipe.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {parsedPasteTeam.map((p, idx) => {
                  const { plus, minus } = getNatureStatModifiers(p.nature);

                  return (
                    <div
                      key={p.name + '-' + idx}
                      className="bg-slate-950/70 border border-slate-800/90 hover:border-slate-700 rounded-xl p-2.5 flex flex-col gap-2 shadow-sm transition-colors"
                    >
                      {/* Header: Sprite, Name, Item */}
                      <div className="flex items-center gap-2">
                        <img
                          src={getPokeIcon(p.name)}
                          alt={p.name}
                          className="w-8 h-8 object-contain shrink-0"
                          onError={e => {
                            e.currentTarget.src =
                              'https://r2.limitlesstcg.net/pokemon/gen9/unown.png';
                          }}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="font-bold text-xs text-slate-100 truncate leading-tight">
                            {p.name || '???'}
                          </div>
                          <div className="text-[10px] text-amber-300/90 font-medium truncate leading-tight">
                            {p.item ? `@ ${p.item}` : 'Sem item'}
                          </div>
                        </div>
                      </div>

                      {/* Ability & Nature */}
                      <div className="grid grid-cols-2 gap-1 bg-slate-900/90 rounded-lg px-2 py-1 border border-slate-800/60 text-[9px]">
                        <div className="min-w-0 truncate">
                          <span className="text-[8px] uppercase tracking-wider font-bold text-slate-500 mr-1">
                            Ab:
                          </span>
                          <span className="text-slate-300 font-medium">{p.ability || '-'}</span>
                        </div>
                        <div className="min-w-0 truncate text-right">
                          <span className="text-[8px] uppercase tracking-wider font-bold text-slate-500 mr-1">
                            Nat:
                          </span>
                          <span className="text-indigo-300 font-medium">{displayNatureName(p.nature)}</span>
                        </div>
                      </div>

                      {/* EVs Grid with + for buffed and - for debuffed */}
                      <div className="grid grid-cols-6 gap-1">
                        {(['hp', 'atk', 'def', 'spa', 'spd', 'spe'] as const).map(stat => {
                          const isPlus = plus === stat;
                          const isMinus = minus === stat;
                          const val = p.evs[stat] || 0;

                          return (
                            <div
                              key={stat}
                              className={`rounded-md py-1 px-0.5 text-center border ${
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
                        {p.moves.map((move, midx) => (
                          <div
                            key={midx}
                            className="bg-slate-900/90 border border-slate-800/80 rounded px-1.5 py-0.5 text-[9px] text-slate-200 font-medium truncate text-center"
                            title={move}
                          >
                            {move || '-'}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Column: Pokepaste Textarea Panel */}
          <div className="flex flex-col gap-1.5 h-full">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Pokepaste
              </span>
              {pasteError && <span className="text-[10px] text-red-400 font-semibold">{pasteError}</span>}
            </div>

            <textarea
              value={pasteInput}
              onChange={e => {
                setPasteInput(e.target.value);
                if (pasteError) setPasteError('');
              }}
              placeholder={"Aerodactyl @ Aerodactylite\nAbility: Unnerve\nLevel: 50\nEVs: 12 HP / 12 Atk / 9 Def / 1 SpD / 32 Spe\nJolly Nature\n- Rock Slide\n- Dual Wingbeat\n- Tailwind\n- Protect"}
              className="w-full flex-1 min-h-[300px] bg-slate-950/90 border border-slate-800 focus:border-blue-500 rounded-xl p-3 font-mono text-[11px] leading-relaxed text-slate-200 focus:outline-none custom-scrollbar resize-none transition-colors shadow-inner"
            />
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex justify-end items-center gap-2.5 pt-3 border-t border-slate-800 shrink-0">
          <button
            onClick={onClose}
            className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold px-4 py-1.5 rounded-xl transition-all cursor-pointer"
          >
            Cancelar
          </button>
          <button
            onClick={handleSave}
            disabled={isSavingTeam || parsedPasteTeam.length !== 6 || !newTeamName.trim()}
            className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold px-5 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shadow-lg shadow-blue-600/25"
          >
            <span>{isSavingTeam ? 'Salvando...' : 'Importar Time'}</span>
          </button>
        </div>

      </div>
    </div>
  );
};

export default AddTeamModal;
