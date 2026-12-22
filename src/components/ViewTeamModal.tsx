import { useState, useMemo } from 'react';
import type { TeamData } from '../types';
import { exportToPokepaste, parsePokepaste } from '../utils';
import PokemonCard from './PokemonCard';
import {
  AlertIcon,
  CheckIcon,
  ClipboardIcon,
  CloseIcon,
  CopyIcon,
  RefreshIcon,
  TrashIcon,
} from './icons';

interface ViewTeamModalProps {
  viewingTeam: TeamData | null;
  onClose: () => void;
  deleteTeam: (teamId: string) => void;
  onUpdateTeam: (
    teamId: string,
    newPlayerName: string,
    pasteText: string,
    rentalCode: string
  ) => Promise<string | null>;
}

const ViewTeamModal = ({ viewingTeam, onClose, deleteTeam, onUpdateTeam }: ViewTeamModalProps) => {
  if (!viewingTeam) return null;
  return (
    <ViewTeamModalContent
      key={viewingTeam.id}
      viewingTeam={viewingTeam}
      onClose={onClose}
      deleteTeam={deleteTeam}
      onUpdateTeam={onUpdateTeam}
    />
  );
};

type ViewTeamModalContentProps = ViewTeamModalProps & { viewingTeam: TeamData };

const ViewTeamModalContent = ({
  viewingTeam,
  onClose,
  deleteTeam,
  onUpdateTeam,
}: ViewTeamModalContentProps) => {
  const [playerName, setPlayerName] = useState(viewingTeam.player_name);
  const [rentalCode, setRentalCode] = useState(viewingTeam.rental_code || '');
  const [pasteInput, setPasteInput] = useState(() => exportToPokepaste(viewingTeam));
  const [isCopied, setIsCopied] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const parsedTeam = useMemo(() => parsePokepaste(pasteInput), [pasteInput]);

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
      const errorMsg = await onUpdateTeam(viewingTeam.id, name, pasteInput, rentalCode);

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

  const isComplete = parsedTeam.length === 6;
  const countTone = isComplete
    ? 'border-ok/40 bg-ok/10 text-ok'
    : parsedTeam.length > 0
      ? 'border-warn/40 bg-warn/10 text-warn'
      : 'border-ink-700 bg-ink-900 text-muted';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4">
      <div className="absolute inset-0 bg-black/75" onClick={onClose}></div>

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="view-team-title"
        className="relative flex max-h-[calc(100dvh-1rem)] w-full max-w-6xl flex-col overflow-hidden rounded-xl border border-ink-700 bg-ink-900 sm:max-h-[92dvh]"
      >
        <div className="shrink-0 border-b border-ink-700/70 p-3 sm:p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2">
              <h2 id="view-team-title" className="truncate text-base font-semibold text-paper">
                Detalhes e edição do time
              </h2>
              {isDirty && (
                <span className="shrink-0 rounded-md border border-warn/40 bg-warn/10 px-2 py-0.5 text-[10px] font-semibold text-warn">
                  Modificado
                </span>
              )}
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

          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-ink-700 bg-ink-950 px-2.5 py-2 sm:gap-3">
            <div className="flex min-w-[180px] flex-1 items-center gap-2">
              <label htmlFor="view-team-name" className="shrink-0 text-[11px] font-medium text-paper-dim">
                Nome
              </label>
              <input
                id="view-team-name"
                type="text"
                value={playerName}
                onChange={e => {
                  setPlayerName(e.target.value);
                  if (saveStatus) setSaveStatus(null);
                }}
                placeholder="Ex: Wolfe Glick"
                className="h-10 min-w-0 flex-1 rounded-md border border-ink-700 bg-ink-900 px-2.5 text-base text-paper outline-none transition-colors placeholder:text-faint focus:border-accent sm:text-xs"
              />
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="view-team-rental" className="shrink-0 text-[11px] font-medium text-paper-dim">
                Rental
              </label>
              <input
                id="view-team-rental"
                type="text"
                value={rentalCode}
                onChange={e => {
                  setRentalCode(e.target.value.toUpperCase());
                  if (saveStatus) setSaveStatus(null);
                }}
                placeholder="Ex: H7HM18T977"
                className="h-10 w-28 rounded-md border border-ink-700 bg-ink-900 px-2.5 font-mono text-base text-link outline-none transition-colors placeholder:text-faint focus:border-accent sm:w-32 sm:text-xs"
              />
            </div>

            <div className="shrink-0">
              <span
                className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-2 text-[11px] font-medium ${countTone}`}
              >
                {isComplete ? (
                  <CheckIcon className="h-3.5 w-3.5" />
                ) : (
                  <AlertIcon className="h-3.5 w-3.5" />
                )}
                <span className="font-mono tabular-nums">{parsedTeam.length}/6 Pokémon</span>
              </span>
            </div>
          </div>
        </div>

        <div className="custom-scrollbar min-h-0 flex-1 overflow-y-auto p-3 sm:p-4">
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_320px]">
            <div className="flex min-w-0 flex-col gap-2">
              <span className="text-[11px] font-semibold text-paper-dim">Cards dos Pokémon</span>

              {parsedTeam.length === 0 ? (
                <div className="flex min-h-[160px] flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-ink-700 bg-ink-950/40 p-6 text-center sm:min-h-[280px]">
                  <ClipboardIcon className="h-6 w-6 text-faint" />
                  <p className="text-xs font-medium text-paper-dim">
                    Nenhum Pokémon válido encontrado no Pokepaste.
                  </p>
                  <p className="text-[11px] text-muted">Edite o texto ao lado para carregar a equipe.</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2 lg:grid-cols-3">
                  {parsedTeam.map((p, idx) => (
                    <PokemonCard key={p.name + '-' + idx} poke={p} />
                  ))}
                </div>
              )}
            </div>

            <div className="flex min-w-0 flex-col gap-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="view-team-pokepaste" className="text-[11px] font-semibold text-paper-dim">
                  Texto do Pokepaste
                </label>
                <div className="flex items-center gap-1.5">
                  {isDirty && (
                    <button
                      type="button"
                      onClick={handleReset}
                      className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border border-ink-700 bg-ink-850 px-2 text-[10px] font-medium text-paper-dim transition-colors hover:border-ink-600 hover:text-paper"
                      title="Restaurar valores iniciais"
                    >
                      <RefreshIcon className="h-3 w-3" />
                      Restaurar
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleCopy}
                    className={`inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border px-2 text-[10px] font-semibold transition-colors ${
                      isCopied
                        ? 'border-ok/40 bg-ok/10 text-ok'
                        : 'border-accent/40 bg-accent/10 text-accent hover:bg-accent/15'
                    }`}
                  >
                    {isCopied ? <CheckIcon className="h-3 w-3" /> : <CopyIcon className="h-3 w-3" />}
                    {isCopied ? 'Copiado' : 'Copiar'}
                  </button>
                </div>
              </div>

              <textarea
                id="view-team-pokepaste"
                value={pasteInput}
                onChange={e => {
                  setPasteInput(e.target.value);
                  if (saveStatus) setSaveStatus(null);
                }}
                placeholder="Cole ou edite a exportação do Pokepaste aqui..."
                className="custom-scrollbar min-h-[220px] w-full flex-1 resize-none rounded-lg border border-ink-700 bg-ink-950 p-3 font-mono text-base leading-relaxed text-paper outline-none transition-colors placeholder:text-faint focus:border-accent sm:text-[11px] lg:min-h-[320px]"
              />
            </div>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-ink-700/70 p-3 sm:px-4">
          <button
            type="button"
            onClick={() => deleteTeam(viewingTeam.id)}
            className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-md border border-danger/40 bg-danger/10 px-3 text-xs font-semibold text-danger transition-colors hover:bg-danger/15 sm:h-9"
          >
            <TrashIcon className="h-3.5 w-3.5" />
            Excluir time
          </button>

          <div className="flex flex-wrap items-center justify-end gap-2">
            {saveStatus && (
              <span
                role={saveStatus.type === 'error' ? 'alert' : 'status'}
                className={`text-[11px] font-medium ${
                  saveStatus.type === 'success' ? 'text-ok' : 'text-danger'
                }`}
              >
                {saveStatus.message}
              </span>
            )}

            <button
              type="button"
              onClick={onClose}
              className="h-10 cursor-pointer rounded-md border border-ink-600 px-3.5 text-xs font-semibold text-paper-dim transition-colors hover:bg-ink-800 hover:text-paper sm:h-9"
            >
              Fechar
            </button>

            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving || parsedTeam.length !== 6 || !playerName.trim()}
              className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-md bg-accent px-4 text-xs font-semibold text-on-accent transition-colors hover:bg-accent-soft disabled:cursor-not-allowed disabled:opacity-45 sm:h-9"
            >
              <CheckIcon className="h-3.5 w-3.5" />
              {isSaving ? 'Salvando…' : 'Salvar alterações'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ViewTeamModal;
