import { useState, useMemo, useEffect } from 'react';
import type { TeamData } from '../types';
import { getPokeIcon, displayNatureName, exportToPokepaste, parsePokepaste, getNatureStatModifiers } from '../utils';

interface ViewTeamModalProps {
  viewingTeam: TeamData | null;
  onClose: () => void;
  deleteTeam: (playerName: string) => void;
  onUpdateTeam: (
    oldPlayerName: string,
    newPlayerName: string,
    pasteText: string,
    rentalCode: string
  ) => Promise<string | null>;
}

const ViewTeamModal = ({
  viewingTeam,
  onClose,
  deleteTeam,
  onUpdateTeam,
}: ViewTeamModalProps) => {
  const [playerName, setPlayerName] = useState('');
  const [rentalCode, setRentalCode] = useState('');
  const [pasteInput, setPasteInput] = useState('');
  const [isCopied, setIsCopied] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    if (viewingTeam) {
      setPlayerName(viewingTeam.player_name);
      setRentalCode(viewingTeam.rental_code || '');
      setPasteInput(exportToPokepaste(viewingTeam));
      setSaveStatus(null);
      setIsCopied(false);
    }
  }, [viewingTeam]);

  const parsedTeam = useMemo(() => parsePokepaste(pasteInput), [pasteInput]);

  if (!viewingTeam) return null;

  const originalPaste = exportToPokepaste(viewingTeam);
  const isDirty =
    playerName.trim() !== viewingTeam.player_name.trim() ||
    rentalCode.trim() !== (viewingTeam.rental_code || '').trim() ||
    pasteInput.trim() !== originalPaste.trim();

  const handleReset = () => {
    setPlayerName(viewingTeam.player_name);
    setRentalCode(viewingTeam.rental_code || '');
    setPasteInput(originalPaste);
    setSaveStatus(null);
  };

  const handleSave = async () => {
    if (isSaving) return;
    const name = playerName.trim();
    if (!name) {
      setSaveStatus({ type: 'error', message: 'Informe um nome para o jogador/time.' });
      return;
    }
    if (parsedTeam.length !== 6) {
      setSaveStatus({
        type: 'error',
        message: `O Pokepaste precisa ter exatamente 6 Pokémon. Encontrei ${parsedTeam.length}.`,
      });
      return;
    }

    setIsSaving(true);
    setSaveStatus(null);

    try {
      const errorMsg = await onUpdateTeam(
        viewingTeam.player_name,
        name,
        pasteInput,
        rentalCode
      );

      if (errorMsg) {
        setSaveStatus({ type: 'error', message: errorMsg });
      } else {
        setSaveStatus({ type: 'success', message: 'Time salvo com sucesso!' });
        setTimeout(() => {
          setSaveStatus(prev => (prev?.type === 'success' ? null : prev));
        }, 3000);
      }
    } catch (err) {
      setSaveStatus({
        type: 'error',
        message: err instanceof Error ? err.message : 'Erro ao salvar o time.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(pasteInput);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-md" onClick={onClose}></div>
      
      <div className="relative glass w-full max-w-6xl rounded-2xl shadow-2xl p-4 sm:p-5 flex flex-col border border-slate-700/60 bg-slate-900/95">
        
        {/* Header & Form Bar */}
        <div className="flex flex-col gap-2 pb-3 border-b border-slate-800 shrink-0">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <span className="text-lg">📋</span>
              <h2 className="text-base sm:text-lg font-bold text-slate-100">
                Detalhes &amp; Edição do Time
              </h2>
              {isDirty && (
                <span className="text-[10px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded-full">
                  Modificado
                </span>
              )}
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
                value={playerName}
                onChange={e => {
                  setPlayerName(e.target.value);
                  if (saveStatus) setSaveStatus(null);
                }}
                placeholder="Ex: Wolfe Glick"
                className="w-full bg-slate-900 border border-slate-700/80 focus:border-indigo-500 rounded-lg px-2.5 py-1 text-xs text-slate-100 font-semibold focus:outline-none transition-colors"
              />
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider shrink-0">
                Rental:
              </label>
              <input
                type="text"
                value={rentalCode}
                onChange={e => {
                  setRentalCode(e.target.value.toUpperCase());
                  if (saveStatus) setSaveStatus(null);
                }}
                placeholder="Ex: H7HM18T977"
                className="w-36 bg-slate-900 border border-slate-700/80 focus:border-indigo-500 rounded-lg px-2 py-1 text-xs font-mono text-indigo-300 focus:outline-none transition-colors uppercase tracking-wider"
              />
            </div>

            <div className="shrink-0">
              <span
                className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border flex items-center gap-1 leading-none ${
                  parsedTeam.length === 6
                    ? 'text-emerald-400 bg-emerald-950/40 border-emerald-700/50'
                    : 'text-amber-400 bg-amber-950/40 border-amber-700/50'
                }`}
              >
                <span>{parsedTeam.length === 6 ? '✓' : '⚠️'}</span>
                <span>{parsedTeam.length}/6 Pokémon</span>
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
                Cards dos Pokémon ({parsedTeam.length}/6)
              </span>
              <span className="text-[10px] text-slate-500">Preview dinâmico</span>
            </div>

            {parsedTeam.length === 0 ? (
              <div className="bg-slate-950/40 border border-dashed border-slate-800 rounded-xl p-8 text-center text-xs text-slate-400 flex flex-col items-center justify-center min-h-[280px]">
                <span className="text-2xl mb-1">📋</span>
                <p className="font-semibold text-slate-300">Nenhum Pokémon válido encontrado no Pokepaste.</p>
                <p className="text-[10px] text-slate-500 mt-0.5">Edite o texto ao lado para carregar a equipe.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {parsedTeam.map((p, idx) => {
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

                      {/* Moves Grid (directly under EVs, no empty void!) */}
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
                Texto Pokepaste
              </span>
              <div className="flex items-center gap-1">
                {isDirty && (
                  <button
                    onClick={handleReset}
                    className="text-[10px] bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold px-2 py-0.5 rounded-md transition-all cursor-pointer"
                    title="Restaurar valores iniciais"
                  >
                    Restaurar
                  </button>
                )}
                <button
                  onClick={handleCopy}
                  className="text-[10px] bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-2.5 py-0.5 rounded-md transition-all cursor-pointer shadow-sm"
                >
                  {isCopied ? '✓ Copiado!' : 'Copiar'}
                </button>
              </div>
            </div>

            <textarea
              value={pasteInput}
              onChange={e => {
                setPasteInput(e.target.value);
                if (saveStatus) setSaveStatus(null);
              }}
              placeholder="Cole ou edite a exportação do Pokepaste aqui..."
              className="w-full flex-1 min-h-[300px] bg-slate-950/90 border border-slate-800 focus:border-indigo-500 rounded-xl p-3 font-mono text-[11px] leading-relaxed text-slate-200 focus:outline-none custom-scrollbar resize-none transition-colors shadow-inner"
            />
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex justify-between items-center pt-3 border-t border-slate-800 shrink-0">
          <button
            onClick={() => deleteTeam(viewingTeam.player_name)}
            className="bg-red-950/30 hover:bg-red-900/50 text-red-400 hover:text-red-300 border border-red-900/40 hover:border-red-600/50 text-xs font-bold px-3.5 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
          >
            <span>🗑️</span> Excluir Time
          </button>

          <div className="flex items-center gap-2.5">
            {saveStatus && (
              <span
                className={`text-xs font-semibold px-2.5 py-1 rounded-lg border ${
                  saveStatus.type === 'success'
                    ? 'text-emerald-400 bg-emerald-950/50 border-emerald-800/60'
                    : 'text-red-400 bg-red-950/50 border-red-800/60'
                }`}
              >
                {saveStatus.message}
              </span>
            )}

            <button
              onClick={onClose}
              className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold px-4 py-1.5 rounded-xl transition-all cursor-pointer"
            >
              Fechar
            </button>

            <button
              onClick={handleSave}
              disabled={isSaving || parsedTeam.length !== 6 || !playerName.trim()}
              className="bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold px-5 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shadow-lg shadow-indigo-600/25"
            >
              <span>💾</span>
              <span>{isSaving ? 'Salvando...' : 'Salvar Alterações'}</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};

export default ViewTeamModal;
