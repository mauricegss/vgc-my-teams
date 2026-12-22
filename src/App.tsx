import { useState, useMemo, useEffect } from 'react';
import rawData from '../dados-completos.json';
import type { TeamData, Pokemon } from './types';
import {
  findIsolatedTeams,
  calculateTeamTransitionCost,
  parsePokepaste,
  displayNatureName,
  countPokemonVariations,
  calculateComboTotalVp,
  getPokemonSharingMode,
  ensureTeamIds,
  migrateStoredTeamIds,
  buildTeamLabels,
  generateTeamId,
} from './utils';

// Import refactored components
import PokemonIcon from './components/PokemonIcon';
import TeamCardRow from './components/TeamCardRow';
import AddTeamModal from './components/AddTeamModal';
import FrequencyModal from './components/FrequencyModal';
import CompareTeamsModal from './components/CompareTeamsModal';
import ViewTeamModal from './components/ViewTeamModal';
import { AuthGate, AccountButton } from './components/AuthGate';
import type { AuthUser } from './components/AuthGate';
import {
  ArrowRightIcon,
  BoltIcon,
  BrandMark,
  CloseIcon,
  CompareIcon,
  EyeOffIcon,
  FrequencyIcon,
  HomeIcon,
  PlusIcon,
  RefreshIcon,
} from './components/icons';



const normalizeSelectedTeamSlots = (value: unknown) => {
  const slots = Array.isArray(value) ? value : [];
  return [0, 1, 2].map(index => typeof slots[index] === 'string' ? slots[index] : '');
};

const cleanTeamsForJson = (teamsToExport: TeamData[]) => (
  teamsToExport.map(teamData => ({
    id: teamData.id,
    player_name: teamData.player_name,
    team: teamData.team,
    ...(teamData.rental_code ? { rental_code: teamData.rental_code } : {}),
    ...(teamData.home_count !== undefined ? { home_count: teamData.home_count } : {}),
  }))
);

// Dados locais de fallback (o JSON não tem ids; ensureTeamIds os gera)
const getLocalTeams = (): TeamData[] => {
  const local = Array.isArray(rawData) ? rawData : (rawData as { default?: TeamData[] }).default || [];
  return local as unknown as TeamData[];
};

interface TeamSpaceProps {
  user: AuthUser;
  onLogout: () => Promise<void>;
}

function TeamSpace({ user, onLogout }: TeamSpaceProps) {
  const [activeTooltip, setActiveTooltip] = useState<{
    name: string;
    nature?: string;
    sharingMode?: 'identical' | 'copy' | null;
    x: number;
    y: number;
  } | null>(null);

  const [teams, setTeams] = useState<TeamData[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const teamLabels = useMemo(() => buildTeamLabels(teams), [teams]);

  // Selected Combo State
  const [selectedTeams, setSelectedTeams] = useState<string[]>(() => {
    try {
      return normalizeSelectedTeamSlots(JSON.parse(localStorage.getItem('vgc_selected_combo_teams') || '["", "", ""]'));
    } catch {
      return ['', '', ''];
    }
  });

  const [showAddModal, setShowAddModal] = useState(false);
  const [showAnalysisModal, setShowAnalysisModal] = useState(false);
  const [pokemonCopies, setPokemonCopies] = useState<Record<string, number>>(() => {
    try {
      return JSON.parse(localStorage.getItem('vgc_pokemon_copies') || '{}');
    } catch {
      return {};
    }
  });

  const [showCompareModal, setShowCompareModal] = useState(false);
  const [viewingTeam, setViewingTeam] = useState<TeamData | null>(null);

  const [excludedTeamIds, setExcludedTeamIds] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('vgc_excluded_teams') || '[]');
    } catch {
      return [];
    }
  });

  const toggleExcludeTeam = (teamId: string) => {
    setExcludedTeamIds(prev => {
      const isExcluded = prev.includes(teamId);
      if (isExcluded) {
        return prev.filter(id => id !== teamId);
      } else {
        setSelectedTeams(prevSel => prevSel.map(id => id === teamId ? '' : id));
        return [...prev, teamId];
      }
    });
  };

  useEffect(() => {
    // Times são identificados pelo id; ids antigos (gravados por nome) são migrados
    const applyLoadedTeams = (loaded: TeamData[]) => {
      setTeams(loaded);
      try {
        const rawSelected = JSON.parse(localStorage.getItem('vgc_selected_combo_teams') || '["", "", ""]');
        const migrated = migrateStoredTeamIds(Array.isArray(rawSelected) ? rawSelected : [], loaded);
        setSelectedTeams(normalizeSelectedTeamSlots(migrated));
      } catch {
        // mantém a seleção atual se o storage estiver corrompido
      }
      try {
        const rawExcluded = JSON.parse(localStorage.getItem('vgc_excluded_teams') || '[]');
        const migrated = migrateStoredTeamIds(Array.isArray(rawExcluded) ? rawExcluded : [], loaded);
        setExcludedTeamIds(migrated.filter(Boolean));
      } catch {
        // mantém as exclusões atuais se o storage estiver corrompido
      }
    };

    fetch('/api/teams')
      .then(res => {
        if (!res.ok) throw new Error('Failed to fetch from API');
        return res.json();
      })
      .then(data => {
        if (data && Array.isArray(data) && data.length > 0) {
          const { teams: withIds, changed } = ensureTeamIds(data);
          applyLoadedTeams(withIds);
          // Persiste os ids gerados para dados antigos sem id
          if (changed) {
            fetch('/api/teams', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(cleanTeamsForJson(withIds)),
            }).catch(() => {});
          }
        } else {
          // Fallback to local rawData
          const local = getLocalTeams();
          const { teams: withIds } = ensureTeamIds(local);
          applyLoadedTeams(withIds);
          // If the DB is empty but we have local data, automatically seed the DB
          if (withIds.length > 0) {
            fetch('/api/teams', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(cleanTeamsForJson(withIds)),
            }).catch(() => {});
          }
        }
      })
      .catch(err => {
        console.warn('API error, falling back to local file.', err);
        const local = getLocalTeams();
        const { teams: withIds } = ensureTeamIds(local);
        applyLoadedTeams(withIds);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, []);

  useEffect(() => {
    // Clean up deprecated and unused storage keys to prevent synchronization desync with the JSON file
    localStorage.removeItem('vgc_full_teams_json');
    localStorage.removeItem('vgc_custom_teams');
    localStorage.removeItem('vgc_deleted_teams');
  }, []);

  useEffect(() => {
    localStorage.setItem('vgc_pokemon_copies', JSON.stringify(pokemonCopies));
  }, [pokemonCopies]);

  useEffect(() => {
    localStorage.setItem('vgc_excluded_teams', JSON.stringify(excludedTeamIds));
  }, [excludedTeamIds]);

  useEffect(() => {
    localStorage.setItem('vgc_selected_combo_teams', JSON.stringify(selectedTeams));
  }, [selectedTeams]);

  const deleteTeam = async (teamId: string) => {
    const target = teams.find(t => t.id === teamId);
    if (!target) return;
    const label = teamLabels.get(teamId) || target.player_name;
    if (!window.confirm(`Tem certeza de que deseja excluir permanentemente o time "${label}"?`)) {
      return;
    }
    const nextTeams = teams.filter(t => t.id !== teamId);

    setTeams(nextTeams);
    setViewingTeam(null);
    setSelectedTeams(prev => prev.map(id => id === teamId ? '' : id));

    try {
      await fetch('/api/teams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cleanTeamsForJson(nextTeams)),
      });
    } catch {
      console.warn('Não foi possível sincronizar a exclusão com o servidor.');
    }
  };

  const updateTeamHomeCount = async (teamId: string, count: number) => {
    const nextTeams = teams.map(t =>
      t.id === teamId ? { ...t, home_count: count } : t
    );
    setTeams(nextTeams);
    try {
      await fetch('/api/teams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cleanTeamsForJson(nextTeams)),
      });
    } catch {
      console.warn('Não foi possível sincronizar o home_count com o servidor.');
    }
  };

  const handleSaveTeam = async (playerName: string, pasteText: string, rentalCode: string): Promise<string | null> => {
    const parsedTeam = parsePokepaste(pasteText);
    if (parsedTeam.length !== 6) {
      return `Cole um Pokepaste com 6 Pokemon. Encontrei ${parsedTeam.length}.`;
    }

    const newTeam: TeamData = {
      id: generateTeamId(),
      player_name: playerName,
      team: parsedTeam,
    };
    if (rentalCode.trim()) {
      newTeam.rental_code = rentalCode.trim();
    }
    const nextTeams = [...teams, newTeam];

    setTeams(nextTeams);

    try {
      const response = await fetch('/api/teams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cleanTeamsForJson(nextTeams)),
      });
      if (!response.ok) {
        throw new Error('Nao foi possivel escrever o dados-completos.json.');
      }
    } catch {
      console.warn('Não foi possível sincronizar o novo time com o servidor.');
    }

    return null; // success
  };

  const handleUpdateTeam = async (
    teamId: string,
    newPlayerName: string,
    pasteText: string,
    rentalCode: string
  ): Promise<string | null> => {
    const trimmedName = newPlayerName.trim();
    if (!trimmedName) {
      return 'Informe um nome para identificar o time.';
    }

    const parsedTeam = parsePokepaste(pasteText);
    if (parsedTeam.length !== 6) {
      return `Cole um Pokepaste com 6 Pokemon. Encontrei ${parsedTeam.length}.`;
    }

    const existingTeam = teams.find(t => t.id === teamId);
    if (!existingTeam) {
      return 'Time não encontrado.';
    }

    const updatedTeam: TeamData = {
      ...existingTeam,
      player_name: trimmedName,
      team: parsedTeam,
      rental_code: rentalCode.trim() ? rentalCode.trim() : undefined,
    };

    const nextTeams = teams.map(t => (t.id === teamId ? updatedTeam : t));
    setTeams(nextTeams);
    setViewingTeam(updatedTeam);

    try {
      const response = await fetch('/api/teams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cleanTeamsForJson(nextTeams)),
      });
      if (!response.ok) {
        throw new Error('Não foi possível sincronizar as alterações com o servidor.');
      }
    } catch {
      console.warn('Não foi possível sincronizar o time atualizado com o servidor.');
    }

    return null; // success
  };

  // Computed data
  const activeTeams = useMemo(() => {
    return teams.filter(t => !excludedTeamIds.includes(t.id));
  }, [teams, excludedTeamIds]);

  const isolatedTeams = useMemo(() => findIsolatedTeams(activeTeams, pokemonCopies), [activeTeams, pokemonCopies]);

  const nonIsolatedTeams = useMemo(() => {
    return activeTeams.filter(t => !isolatedTeams.some(iso => iso.id === t.id));
  }, [activeTeams, isolatedTeams]);

  // Slots selection options (cascading)
  const slot1Options = useMemo(() => {
    return activeTeams;
  }, [activeTeams]);

  const slot2Options = useMemo(() => {
    const t1Id = selectedTeams[0];
    const t3Id = selectedTeams[2];
    if (!t1Id) return [];
    const t1 = activeTeams.find(t => t.id === t1Id);
    if (!t1) return [];

    return activeTeams.filter(t => {
      if (t.id === t1Id || t.id === t3Id) return false;
      // Must be compatible with t1 as a pair
      if (calculateComboTotalVp([t1, t], pokemonCopies) > 30) return false;

      if (t3Id) {
        const t3 = activeTeams.find(x => x.id === t3Id);
        if (!t3) return false;
        // The three selected teams must form a compatible combo together
        return calculateComboTotalVp([t1, t, t3], pokemonCopies) <= 30;
      } else {
        // Must have at least one valid partner for Slot 3 in activeTeams
        return activeTeams.some(other =>
          other.id !== t1Id &&
          other.id !== t.id &&
          calculateComboTotalVp([t1, t, other], pokemonCopies) <= 30
        );
      }
    });
  }, [activeTeams, selectedTeams, pokemonCopies]);

  const slot3Options = useMemo(() => {
    const t1Id = selectedTeams[0];
    const t2Id = selectedTeams[1];
    if (!t1Id) return [];
    const t1 = activeTeams.find(t => t.id === t1Id);
    if (!t1) return [];

    return activeTeams.filter(t => {
      if (t.id === t1Id || t.id === t2Id) return false;
      // Must be compatible with t1 as a pair
      if (calculateComboTotalVp([t1, t], pokemonCopies) > 30) return false;

      if (t2Id) {
        const t2 = activeTeams.find(x => x.id === t2Id);
        if (!t2) return false;
        // The three selected teams must form a compatible combo together
        return calculateComboTotalVp([t1, t2, t], pokemonCopies) <= 30;
      } else {
        // Must have at least one valid partner for Slot 2 in activeTeams
        return activeTeams.some(other =>
          other.id !== t1Id &&
          other.id !== t.id &&
          calculateComboTotalVp([t1, other, t], pokemonCopies) <= 30
        );
      }
    });
  }, [activeTeams, selectedTeams, pokemonCopies]);

  const nonIsolatedSlot2Options = useMemo(() => {
    return slot2Options.filter(t => !isolatedTeams.some(iso => iso.id === t.id));
  }, [slot2Options, isolatedTeams]);

  const nonIsolatedSlot3Options = useMemo(() => {
    return slot3Options.filter(t => !isolatedTeams.some(iso => iso.id === t.id));
  }, [slot3Options, isolatedTeams]);

  const possibleFourthTeams = useMemo(() => {
    const t1Id = selectedTeams[0];
    const t2Id = selectedTeams[1];
    const t3Id = selectedTeams[2];

    // Need all 3 slots selected to make a replacement analysis meaningful
    if (!t1Id || !t2Id || !t3Id) return [];

    const t1 = activeTeams.find(t => t.id === t1Id);
    const t2 = activeTeams.find(t => t.id === t2Id);
    const t3 = activeTeams.find(t => t.id === t3Id);

    const candidates = activeTeams.filter(t =>
      t.id !== t1Id &&
      t.id !== t2Id &&
      t.id !== t3Id &&
      !isolatedTeams.some(iso => iso.id === t.id)
    );

    const list: {
      team: TeamData;
      replacements: { slotIndex: number; newTotalVp: number }[];
    }[] = [];

    candidates.forEach(candidate => {
      // Must have swap cost 0 with all selected teams individually
      const hasZeroCostWithAllSelected = [t1, t2, t3].every(selTeam => {
        if (!selTeam) return true;
        return calculateComboTotalVp([candidate, selTeam], pokemonCopies) === 0;
      });

      if (!hasZeroCostWithAllSelected) return;

      const replacements: { slotIndex: number; newTotalVp: number }[] = [];

      // Check Slot 1 replacement
      if (t1) {
        const newCombo = [candidate, t2, t3].filter((x): x is TeamData => !!x);
        const vpCost = calculateComboTotalVp(newCombo, pokemonCopies);
        if (vpCost === 0) {
          replacements.push({ slotIndex: 1, newTotalVp: vpCost });
        }
      }

      // Check Slot 2 replacement
      if (t2) {
        const newCombo = [t1, candidate, t3].filter((x): x is TeamData => !!x);
        const vpCost = calculateComboTotalVp(newCombo, pokemonCopies);
        if (vpCost === 0) {
          replacements.push({ slotIndex: 2, newTotalVp: vpCost });
        }
      }

      // Check Slot 3 replacement
      if (t3) {
        const newCombo = [t1, t2, candidate].filter((x): x is TeamData => !!x);
        const vpCost = calculateComboTotalVp(newCombo, pokemonCopies);
        if (vpCost === 0) {
          replacements.push({ slotIndex: 3, newTotalVp: vpCost });
        }
      }

      if (replacements.length > 0) {
        list.push({ team: candidate, replacements });
      }
    });

    return list;
  }, [selectedTeams, activeTeams, pokemonCopies, isolatedTeams]);

  const handleSlotChange = (index: number, teamId: string) => {
    setSelectedTeams(prev => {
      const next = [...prev];
      next[index] = teamId;
      if (index === 0) {
        next[1] = '';
        next[2] = '';
      } else {
        // Check if the overall combo is compatible, if not, clear the other slot
        const t1 = activeTeams.find(t => t.id === next[0]);
        const t2 = activeTeams.find(t => t.id === next[1]);
        const t3 = activeTeams.find(t => t.id === next[2]);
        if (t1 && t2 && t3) {
          const isComp = calculateComboTotalVp([t1, t2, t3], pokemonCopies) <= 30;
          if (!isComp) {
            if (index === 1) {
              next[2] = '';
            } else {
              next[1] = '';
            }
          }
        }
      }
      return next;
    });
  };

  const clearSlot = (index: number) => {
    setSelectedTeams(prev => {
      const next = prev.filter((_, idx) => idx !== index).filter(Boolean);
      while (next.length < 3) {
        next.push('');
      }
      return next;
    });
  };

  const selectedComboTeams = useMemo(() => {
    return selectedTeams
      .map(id => activeTeams.find(t => t.id === id))
      .filter((t): t is TeamData => !!t);
  }, [selectedTeams, activeTeams]);

  const comboTotalVp = useMemo(() => {
    if (selectedComboTeams.length < 2) return 0;
    return calculateComboTotalVp(selectedComboTeams, pokemonCopies);
  }, [selectedComboTeams, pokemonCopies]);



  const possiblePairsForSelectedTeam = useMemo(() => {
    const t1Id = selectedTeams[0];
    if (!t1Id) return [];

    // If t1 itself is isolated, return no pairs
    if (isolatedTeams.some(iso => iso.id === t1Id)) return [];

    const t1 = activeTeams.find(t => t.id === t1Id);
    if (!t1) return [];

    const candidates = nonIsolatedTeams.filter(t => t.id !== t1Id && calculateComboTotalVp([t1, t], pokemonCopies) <= 30);

    const pairs: { teamA: TeamData; teamB: TeamData | null; totalVp: number }[] = [];
    const matchedCandidates = new Set<string>();

    for (let i = 0; i < candidates.length; i++) {
      for (let j = i + 1; j < candidates.length; j++) {
        const tA = candidates[i];
        const tB = candidates[j];
        const totalVp = calculateComboTotalVp([t1, tA, tB], pokemonCopies);
        if (totalVp <= 30) {
          pairs.push({ teamA: tA, teamB: tB, totalVp });
          matchedCandidates.add(tA.id);
          matchedCandidates.add(tB.id);
        }
      }
    }

    // Add candidates that don't have any compatible pair among candidates
    candidates.forEach(t => {
      if (!matchedCandidates.has(t.id)) {
        const totalVp = calculateComboTotalVp([t1, t], pokemonCopies);
        if (totalVp <= 30) {
          pairs.push({ teamA: t, teamB: null, totalVp });
        }
      }
    });

    return pairs.sort((a, b) => a.totalVp - b.totalVp);
  }, [activeTeams, nonIsolatedTeams, isolatedTeams, selectedTeams, pokemonCopies]);

  const orderedTeams = useMemo(() => {
    return [...teams].sort((a, b) => {
      const aExcluded = excludedTeamIds.includes(a.id);
      const bExcluded = excludedTeamIds.includes(b.id);
      if (aExcluded && !bExcluded) return 1;
      if (!aExcluded && bExcluded) return -1;

      const aIsolated = isolatedTeams.some(iso => iso.id === a.id);
      const bIsolated = isolatedTeams.some(iso => iso.id === b.id);
      if (aIsolated && !bIsolated) return -1;
      if (!aIsolated && bIsolated) return 1;

      return 0;
    });
  }, [teams, excludedTeamIds, isolatedTeams]);











  const pokemonFrequencies = useMemo(() => {
    const counts = new Map<string, number>();
    const buildsMap = new Map<string, Pokemon[]>();

    activeTeams.forEach(t => {
      t.team.forEach(p => {
        if (p.name) {
          counts.set(p.name, (counts.get(p.name) || 0) + 1);
          if (!buildsMap.has(p.name)) {
            buildsMap.set(p.name, []);
          }
          buildsMap.get(p.name)!.push(p);
        }
      });
    });

    return Array.from(counts.entries())
      .filter(([, count]) => count > 1)
      .map(([name, count]) => {
        const builds = buildsMap.get(name) || [];
        const variations = countPokemonVariations(builds);
        return { name, count, variations };
      })
      .sort((a, b) => b.count - a.count);
  }, [activeTeams]);

  const [comparePokemon, setComparePokemon] = useState<string>('');
  const [compareReferenceTeam, setCompareReferenceTeam] = useState<string>('');


  const totalHomeCount = useMemo(() => {
    return activeTeams.reduce((sum, t) => sum + (t.home_count ?? 0), 0);
  }, [activeTeams]);

  if (isLoading) {
    return (
      <div className="flex min-h-dvh w-full flex-col items-center justify-center gap-3 bg-ink-950 text-muted">
        <div className="h-7 w-7 animate-spin rounded-full border-2 border-ink-700 border-t-accent" />
        <p className="text-xs font-medium">Carregando seus times…</p>
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[1400px] flex-col gap-3 p-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] sm:gap-4 sm:p-4 lg:h-dvh lg:overflow-hidden">
      <header className="grid shrink-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-2 rounded-lg border border-ink-700 bg-ink-900 p-2.5 sm:flex sm:justify-between sm:gap-2 sm:px-3 sm:py-2">
        <div className="flex min-w-0 items-center gap-2">
          <BrandMark className="h-5 w-5 shrink-0 text-accent" />
          <h1 className="truncate font-display text-xl font-semibold leading-none text-paper">
            VGC <span className="font-medium text-paper-dim">My Teams</span>
          </h1>
        </div>

        <div className="justify-self-end sm:order-4">
          <AccountButton user={user} onLogout={onLogout} />
        </div>

        <div className="col-span-2 grid grid-cols-3 gap-2 sm:order-3 sm:flex sm:w-auto sm:shrink-0 sm:items-center">
          <button
            type="button"
            onClick={() => setShowCompareModal(true)}
            className="inline-flex h-9 min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-ink-700 bg-ink-850 px-2 text-[11px] font-semibold text-paper-dim transition-colors hover:border-ink-600 hover:bg-ink-800 hover:text-paper sm:h-8 sm:px-2.5"
          >
            <CompareIcon className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Comparar</span>
          </button>
          <button
            type="button"
            onClick={() => setShowAnalysisModal(true)}
            className="inline-flex h-9 min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-ink-700 bg-ink-850 px-2 text-[11px] font-semibold text-paper-dim transition-colors hover:border-ink-600 hover:bg-ink-800 hover:text-paper sm:h-8 sm:px-2.5"
          >
            <FrequencyIcon className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Frequência</span>
          </button>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex h-9 min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-md bg-accent px-2 text-[11px] font-semibold text-on-accent transition-colors hover:bg-accent-soft sm:h-8 sm:px-2.5"
          >
            <PlusIcon className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Criar time</span>
          </button>
        </div>
      </header>

      <div className="flex flex-col gap-3 lg:grid lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-4">
        {/* Banco de Times */}
        <section className="flex min-w-0 flex-col rounded-lg border border-ink-700 bg-ink-900 p-2.5 lg:h-full lg:min-h-0">
          <div className="mb-2 flex shrink-0 items-center justify-between gap-2">
            <div className="flex min-w-0 items-baseline gap-2">
              <h2 className="font-display text-lg font-semibold leading-none text-paper">Banco de Times</h2>
              <span className="truncate text-[11px] font-medium text-muted">
                {teams.length - activeTeams.length > 0
                  ? `${activeTeams.length} ativos de ${teams.length}`
                  : `${teams.length} ${teams.length === 1 ? 'time' : 'times'}`}
              </span>
            </div>
            <div
              className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-ink-700 bg-ink-850 px-2 py-1 text-[11px] text-paper-dim"
              title="Total de Pokémon que você já tem no HOME nos times ativos"
            >
              <HomeIcon className="h-3.5 w-3.5 text-accent" />
              <span className="font-mono font-semibold tabular-nums text-paper">{totalHomeCount}</span>
            </div>
          </div>

          <div className="custom-scrollbar grid grid-cols-1 content-start gap-1.5 sm:grid-cols-2 lg:min-h-0 lg:flex-1 lg:grid-cols-3 lg:overflow-y-auto lg:pr-1">
            {orderedTeams.map((team) => (
              <TeamCardRow
                key={team.id}
                team={team}
                label={teamLabels.get(team.id) || team.player_name}
                isExcluded={excludedTeamIds.includes(team.id)}
                isIsolated={isolatedTeams.some(iso => iso.id === team.id)}
                toggleExcludeTeam={toggleExcludeTeam}
                setViewingTeam={setViewingTeam}
                setActiveTooltip={setActiveTooltip}
                updateTeamHomeCount={updateTeamHomeCount}
              />
            ))}
            {Array.from({ length: Math.max(0, 18 - orderedTeams.length) }).map((_, idx) => (
              <div
                key={`empty-placeholder-${idx}`}
                className="hidden min-h-[68px] select-none flex-col justify-between gap-1.5 rounded-lg border border-dashed border-ink-800 bg-ink-950/30 p-2 opacity-60 sm:flex"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-medium text-faint">
                    Time vazio #{orderedTeams.length + idx + 1}
                  </span>
                  <span className="rounded-sm border border-ink-800 bg-ink-900 px-1.5 py-0.5 font-mono text-[10px] text-faint">
                    XXXX-XXXX
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-ink-800/60 pt-1.5">
                  <div className="flex gap-0.5">
                    {Array.from({ length: 6 }).map((_, pIdx) => (
                      <span key={pIdx} className="h-6 w-6 rounded-full border border-dashed border-ink-800 bg-ink-900/60" />
                    ))}
                  </div>
                  <EyeOffIcon className="h-3.5 w-3.5 text-ink-700" />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Criar Composição */}
        <section className="flex min-w-0 flex-col rounded-lg border border-ink-700 bg-ink-900 p-2.5 lg:h-full lg:min-h-0">
          <div className="mb-2 flex shrink-0 flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold leading-none text-paper">Criar Composição</h2>
            <div className="flex flex-wrap items-center gap-2">
              {selectedTeams.some(Boolean) && (
                <button
                  type="button"
                  onClick={() => setSelectedTeams(['', '', '', ''])}
                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-md border border-ink-700 bg-ink-850 px-2 text-[11px] font-medium text-paper-dim transition-colors hover:border-ink-600 hover:text-paper"
                >
                  <CloseIcon className="h-3 w-3" />
                  Limpar
                </button>
              )}
              {selectedComboTeams.length >= 2 && (
                <span className="inline-flex h-8 items-center gap-1.5 rounded-md border border-ok/40 bg-ok/10 px-2 text-[11px] text-ok">
                  <span className="text-muted">Custo total</span>
                  <strong className="font-mono font-semibold tabular-nums">{comboTotalVp} VP</strong>
                </span>
              )}
            </div>
          </div>

          <div className="custom-scrollbar flex flex-col gap-3 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:pr-1">
            {/* Slot 1: Time Base */}
            <div className="flex flex-col gap-1.5 rounded-lg border border-ink-700 bg-ink-850 p-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-paper-dim">Time base (Slot 1)</span>
                {selectedTeams[0] && (
                  <button
                    type="button"
                    onClick={() => clearSlot(0)}
                    className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md px-1.5 text-[11px] font-medium text-danger transition-colors hover:bg-danger/10"
                  >
                    <CloseIcon className="h-3 w-3" />
                    Remover
                  </button>
                )}
              </div>
              {!selectedTeams[0] ? (
                <select
                  value=""
                  onChange={e => handleSlotChange(0, e.target.value)}
                  className="h-10 w-full cursor-pointer rounded-md border border-ink-700 bg-ink-950 px-2.5 text-base text-paper outline-none transition-colors focus:border-accent sm:h-9 sm:text-xs"
                >
                  <option value="">Selecione o time base...</option>
                  {slot1Options.map(t => (
                    <option key={t.id} value={t.id}>{teamLabels.get(t.id) || t.player_name}</option>
                  ))}
                </select>
              ) : (
                (() => {
                  const team = activeTeams.find(t => t.id === selectedTeams[0]);
                  if (!team) return null;
                  return (
                    <div className="flex flex-col gap-2 rounded-md border border-ink-700 bg-ink-900 p-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                      <div className="flex min-w-0 flex-1 flex-col gap-1">
                        <span className="truncate text-xs font-semibold text-paper">
                          {teamLabels.get(team.id) || team.player_name}
                        </span>
                        {team.rental_code && (
                          <span className="w-fit select-all rounded-sm border border-link/25 bg-link/10 px-1.5 py-0.5 font-mono text-[10px] leading-none text-link">
                            {team.rental_code}
                          </span>
                        )}
                      </div>
                      <div className="flex shrink-0 gap-0.5">
                        {team.team.map((p, i) => (
                          <PokemonIcon
                            key={i}
                            poke={p}
                            sharingMode={getPokemonSharingMode(p, team, selectedComboTeams)}
                            setActiveTooltip={setActiveTooltip}
                          />
                        ))}
                      </div>
                    </div>
                  );
                })()
              )}
            </div>

            {/* Combinações para os slots 2 e 3 */}
            {selectedTeams[0] && !selectedTeams[1] && !selectedTeams[2] && (
              <div className="flex shrink-0 flex-col gap-1.5 rounded-lg border border-ink-700 bg-ink-850 p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex min-w-0 items-center gap-1.5 text-[11px] font-semibold text-paper-dim">
                    <BoltIcon className="h-3.5 w-3.5 shrink-0 text-accent" />
                    <span className="truncate">Combinações para os slots 2 e 3</span>
                  </span>
                  <span className="shrink-0 rounded-md border border-ink-700 bg-ink-900 px-1.5 py-0.5 text-[10px] font-medium text-muted">
                    {possiblePairsForSelectedTeam.length} {possiblePairsForSelectedTeam.length === 1 ? 'opção' : 'opções'}
                  </span>
                </div>
                {possiblePairsForSelectedTeam.length === 0 ? (
                  <div className="rounded-md border border-dashed border-warn/35 bg-warn/10 p-2 text-center text-[11px] leading-relaxed text-warn">
                    Nenhum time compatível encontrado para fechar o trio com o slot 1.
                  </div>
                ) : (
                  <div className="custom-scrollbar flex max-h-56 flex-col gap-1.5 overflow-y-auto pr-1">
                    {possiblePairsForSelectedTeam.map((pair, idx) => {
                      const { teamA, teamB, totalVp } = pair;
                      const t1 = activeTeams.find(x => x.id === selectedTeams[0])!;
                      const combo = [t1, teamA, teamB].filter((x): x is TeamData => !!x);

                      return (
                        <button
                          type="button"
                          key={`${teamA.id}-${teamB ? teamB.id : 'null'}-${idx}`}
                          onClick={() => {
                            setSelectedTeams(prev => [prev[0], teamA.id, teamB ? teamB.id : '']);
                          }}
                          className="flex w-full cursor-pointer flex-col gap-2 rounded-lg border border-ink-700 bg-ink-900 p-2 text-left transition-colors hover:border-accent/50 hover:bg-ink-800 sm:flex-row sm:items-center sm:justify-between sm:gap-3"
                        >
                          <div className="grid min-w-0 flex-1 grid-cols-1 gap-2 sm:grid-cols-2 sm:divide-x sm:divide-ink-700/60 lg:grid-cols-1 lg:divide-x-0 xl:grid-cols-2 xl:divide-x">
                            <div className={teamB ? 'min-w-0 sm:pr-2 lg:pr-0 xl:pr-2' : 'min-w-0'}>
                              <span className="block truncate text-xs font-semibold text-paper">
                                {teamLabels.get(teamA.id) || teamA.player_name}
                              </span>
                              <div className="mt-1 flex gap-0.5">
                                {teamA.team.map((p, i) => (
                                  <PokemonIcon
                                    key={i}
                                    poke={p}
                                    sharingMode={getPokemonSharingMode(p, teamA, combo)}
                                    setActiveTooltip={setActiveTooltip}
                                  />
                                ))}
                              </div>
                            </div>
                            {teamB ? (
                              <div className="min-w-0 border-t border-ink-700/60 pt-2 sm:border-t-0 sm:pl-2 sm:pt-0 lg:border-t lg:border-ink-700/60 lg:pl-0 lg:pt-2 xl:border-t-0 xl:pl-2 xl:pt-0">
                                <span className="block truncate text-xs font-semibold text-paper">
                                  {teamLabels.get(teamB.id) || teamB.player_name}
                                </span>
                                <div className="mt-1 flex gap-0.5">
                                  {teamB.team.map((p, i) => (
                                    <PokemonIcon
                                      key={i}
                                      poke={p}
                                      sharingMode={getPokemonSharingMode(p, teamB, combo)}
                                      setActiveTooltip={setActiveTooltip}
                                    />
                                  ))}
                                </div>
                              </div>
                            ) : (
                              <div className="flex items-center border-t border-ink-700/60 pt-2 sm:border-t-0 sm:pl-2 sm:pt-0 lg:border-t lg:border-ink-700/60 lg:pl-0 lg:pt-2 xl:border-t-0 xl:pl-2 xl:pt-0">
                                <span className="text-[11px] text-muted">Sem time adicional</span>
                              </div>
                            )}
                          </div>

                          <div className="flex shrink-0 items-center justify-between gap-2 border-t border-ink-700/60 pt-2 sm:flex-col sm:items-end sm:border-l sm:border-t-0 sm:pl-2 sm:pt-0 lg:flex-row lg:items-center lg:justify-between lg:border-l-0 lg:border-t lg:border-ink-700/60 lg:pl-0 lg:pt-2 xl:flex-col xl:items-end xl:border-l xl:border-t-0 xl:pl-2 xl:pt-0">
                            <span className="rounded-sm border border-ok/30 bg-ok/10 px-1.5 py-0.5 text-[10px] font-semibold text-ok">
                              {totalVp} VP
                            </span>
                            <span className="inline-flex items-center gap-1 text-[10px] font-medium text-accent">
                              Selecionar
                              <ArrowRightIcon className="h-3 w-3" />
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Slot 2: Segundo Time */}
            {!selectedTeams[0] ? (
              <div className="pointer-events-none flex select-none flex-col gap-1.5 rounded-lg border border-dashed border-ink-700 bg-ink-900/40 p-2.5 opacity-60">
                <span className="text-[11px] font-semibold text-muted">Segundo time (Slot 2)</span>
                <p className="p-1 text-[11px] text-muted">Selecione o time base primeiro...</p>
              </div>
            ) : (
              <div className="flex flex-col gap-1.5 rounded-lg border border-ink-700 bg-ink-850 p-2.5 transition-colors hover:border-ink-600">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-paper-dim">Segundo time (Slot 2)</span>
                  {selectedTeams[1] && (
                    <button
                      type="button"
                      onClick={() => clearSlot(1)}
                      className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md px-1.5 text-[11px] font-medium text-danger transition-colors hover:bg-danger/10"
                    >
                      <CloseIcon className="h-3 w-3" />
                      Remover
                    </button>
                  )}
                </div>
                {!selectedTeams[1] ? (
                  slot2Options.length === 0 ? (
                    <div className="rounded-md border border-dashed border-warn/35 bg-warn/10 p-2 text-center text-[11px] leading-relaxed text-warn">
                      Nenhum time compatível disponível para o slot 2.
                    </div>
                  ) : (
                    <select
                      value=""
                      onChange={e => handleSlotChange(1, e.target.value)}
                      className="h-10 w-full cursor-pointer rounded-md border border-ink-700 bg-ink-950 px-2.5 text-base text-paper outline-none transition-colors focus:border-accent sm:h-9 sm:text-xs"
                    >
                      <option value="">Selecione o segundo time...</option>
                      {slot2Options.map(t => (
                        <option key={t.id} value={t.id}>{teamLabels.get(t.id) || t.player_name}</option>
                      ))}
                    </select>
                  )
                ) : (
                  (() => {
                    const team = activeTeams.find(t => t.id === selectedTeams[1]);
                    const team1 = activeTeams.find(t => t.id === selectedTeams[0]);
                    const team3 = activeTeams.find(t => t.id === selectedTeams[2]);
                    if (!team || !team1) return null;
                    const transitionCost1 = calculateTeamTransitionCost(team1, team, pokemonCopies).vpCost;
                    const transitionCost3 = team3 ? calculateTeamTransitionCost(team3, team, pokemonCopies).vpCost : null;
                    return (
                      <div className="flex flex-col gap-2 rounded-md border border-ink-700 bg-ink-900 p-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                        <div className="flex min-w-0 flex-1 flex-col gap-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="truncate text-xs font-semibold text-paper">
                              {teamLabels.get(team.id) || team.player_name}
                            </span>
                            <span className="shrink-0 rounded-sm border border-ok/30 bg-ok/10 px-1.5 py-0.5 text-[10px] font-medium text-ok">
                              +{transitionCost1} VP (Slot 1)
                            </span>
                            {transitionCost3 !== null && (
                              <span className="shrink-0 rounded-sm border border-ok/30 bg-ok/10 px-1.5 py-0.5 text-[10px] font-medium text-ok">
                                +{transitionCost3} VP (Slot 3)
                              </span>
                            )}
                          </div>
                          {team.rental_code && (
                            <span className="w-fit select-all rounded-sm border border-link/25 bg-link/10 px-1.5 py-0.5 font-mono text-[10px] leading-none text-link">
                              {team.rental_code}
                            </span>
                          )}
                        </div>
                        <div className="flex shrink-0 gap-0.5">
                          {team.team.map((p, i) => (
                            <PokemonIcon
                              key={i}
                              poke={p}
                              sharingMode={getPokemonSharingMode(p, team, selectedComboTeams)}
                              setActiveTooltip={setActiveTooltip}
                            />
                          ))}
                        </div>
                      </div>
                    );
                  })()
                )}
              </div>
            )}

            {/* Times possíveis para o Slot 2 */}
            {selectedTeams[0] && !selectedTeams[1] && selectedTeams[2] && (
              <div className="flex shrink-0 flex-col gap-1.5 rounded-lg border border-ink-700 bg-ink-850 p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex min-w-0 items-center gap-1.5 text-[11px] font-semibold text-paper-dim">
                    <BoltIcon className="h-3.5 w-3.5 shrink-0 text-accent" />
                    <span className="truncate">Times possíveis para o slot 2</span>
                  </span>
                  <span className="shrink-0 rounded-md border border-ink-700 bg-ink-900 px-1.5 py-0.5 text-[10px] font-medium text-muted">
                    {nonIsolatedSlot2Options.length} {nonIsolatedSlot2Options.length === 1 ? 'time' : 'times'}
                  </span>
                </div>
                {nonIsolatedSlot2Options.length === 0 ? (
                  <div className="rounded-md border border-dashed border-warn/35 bg-warn/10 p-2 text-center text-[11px] leading-relaxed text-warn">
                    Nenhum time compatível com ambos os selecionados para o slot 2.
                  </div>
                ) : (
                  <div className="custom-scrollbar flex gap-2 overflow-x-auto pb-1.5">
                    {nonIsolatedSlot2Options.map(t => {
                      const t1 = activeTeams.find(x => x.id === selectedTeams[0])!;
                      const t3 = activeTeams.find(x => x.id === selectedTeams[2])!;
                      const cost1 = calculateTeamTransitionCost(t1, t, pokemonCopies).vpCost;
                      const cost3 = calculateTeamTransitionCost(t3, t, pokemonCopies).vpCost;
                      const estimatedTotal = calculateComboTotalVp([t1, t, t3], pokemonCopies);

                      const combo = [t1, t, t3].filter((x): x is TeamData => !!x);

                      return (
                        <button
                          type="button"
                          key={t.id}
                          onClick={() => handleSlotChange(1, t.id)}
                          className="flex w-56 shrink-0 cursor-pointer flex-col gap-1.5 rounded-lg border border-ink-700 bg-ink-900 p-2 text-left transition-colors hover:border-accent/50 hover:bg-ink-800"
                        >
                          <span className="block w-full truncate text-xs font-semibold text-paper">
                            {teamLabels.get(t.id) || t.player_name}
                          </span>
                          <div className="flex w-full items-center justify-between gap-1">
                            <span className="shrink-0 rounded-sm border border-accent/30 bg-accent/10 px-1.5 py-0.5 text-[10px] font-semibold text-accent">
                              {estimatedTotal} VP
                            </span>
                            <div className="flex shrink-0 gap-0.5">
                              {t.team.map((p, i) => (
                                <PokemonIcon
                                  key={i}
                                  poke={p}
                                  sharingMode={getPokemonSharingMode(p, t, combo)}
                                  setActiveTooltip={setActiveTooltip}
                                />
                              ))}
                            </div>
                          </div>
                          <div className="mt-0.5 flex items-center justify-between border-t border-ink-700/60 pt-1.5 text-[10px] font-medium text-muted">
                            <span>S1: +{cost1} VP</span>
                            <span>S3: +{cost3} VP</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Times possíveis para o Slot 3 */}
            {selectedTeams[0] && selectedTeams[1] && !selectedTeams[2] && (
              <div className="flex shrink-0 flex-col gap-1.5 rounded-lg border border-ink-700 bg-ink-850 p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex min-w-0 items-center gap-1.5 text-[11px] font-semibold text-paper-dim">
                    <BoltIcon className="h-3.5 w-3.5 shrink-0 text-accent" />
                    <span className="truncate">Times possíveis para o slot 3</span>
                  </span>
                  <span className="shrink-0 rounded-md border border-ink-700 bg-ink-900 px-1.5 py-0.5 text-[10px] font-medium text-muted">
                    {nonIsolatedSlot3Options.length} {nonIsolatedSlot3Options.length === 1 ? 'time' : 'times'}
                  </span>
                </div>
                {nonIsolatedSlot3Options.length === 0 ? (
                  <div className="rounded-md border border-dashed border-warn/35 bg-warn/10 p-2 text-center text-[11px] leading-relaxed text-warn">
                    Nenhum time compatível com ambos os selecionados para o slot 3.
                  </div>
                ) : (
                  <div className="custom-scrollbar flex gap-2 overflow-x-auto pb-1.5">
                    {nonIsolatedSlot3Options.map(t => {
                      const t1 = activeTeams.find(x => x.id === selectedTeams[0])!;
                      const t2 = activeTeams.find(x => x.id === selectedTeams[1])!;
                      const cost1 = calculateTeamTransitionCost(t1, t, pokemonCopies).vpCost;
                      const cost2 = calculateTeamTransitionCost(t2, t, pokemonCopies).vpCost;
                      const estimatedTotal = calculateComboTotalVp([t1, t2, t], pokemonCopies);

                      const combo = [t1, t2, t].filter((x): x is TeamData => !!x);

                      return (
                        <button
                          type="button"
                          key={t.id}
                          onClick={() => handleSlotChange(2, t.id)}
                          className="flex w-56 shrink-0 cursor-pointer flex-col gap-1.5 rounded-lg border border-ink-700 bg-ink-900 p-2 text-left transition-colors hover:border-accent/50 hover:bg-ink-800"
                        >
                          <span className="block w-full truncate text-xs font-semibold text-paper">
                            {teamLabels.get(t.id) || t.player_name}
                          </span>
                          <div className="flex w-full items-center justify-between gap-1">
                            <span className="shrink-0 rounded-sm border border-accent/30 bg-accent/10 px-1.5 py-0.5 text-[10px] font-semibold text-accent">
                              {estimatedTotal} VP
                            </span>
                            <div className="flex shrink-0 gap-0.5">
                              {t.team.map((p, i) => (
                                <PokemonIcon
                                  key={i}
                                  poke={p}
                                  sharingMode={getPokemonSharingMode(p, t, combo)}
                                  setActiveTooltip={setActiveTooltip}
                                />
                              ))}
                            </div>
                          </div>
                          <div className="mt-0.5 flex items-center justify-between border-t border-ink-700/60 pt-1.5 text-[10px] font-medium text-muted">
                            <span>S1: +{cost1} VP</span>
                            <span>S2: +{cost2} VP</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Slot 3: Terceiro Time */}
            {!selectedTeams[0] ? (
              <div className="pointer-events-none flex select-none flex-col gap-1.5 rounded-lg border border-dashed border-ink-700 bg-ink-900/40 p-2.5 opacity-60">
                <span className="text-[11px] font-semibold text-muted">Terceiro time (Slot 3)</span>
                <p className="p-1 text-[11px] text-muted">Selecione o time base primeiro...</p>
              </div>
            ) : (
              <div className="flex flex-col gap-1.5 rounded-lg border border-ink-700 bg-ink-850 p-2.5 transition-colors hover:border-ink-600">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-paper-dim">Terceiro time (Slot 3)</span>
                  {selectedTeams[2] && (
                    <button
                      type="button"
                      onClick={() => clearSlot(2)}
                      className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md px-1.5 text-[11px] font-medium text-danger transition-colors hover:bg-danger/10"
                    >
                      <CloseIcon className="h-3 w-3" />
                      Remover
                    </button>
                  )}
                </div>
                {!selectedTeams[2] ? (
                  slot3Options.length === 0 ? (
                    <div className="rounded-md border border-dashed border-warn/35 bg-warn/10 p-2 text-center text-[11px] leading-relaxed text-warn">
                      Nenhum time compatível disponível para o slot 3.
                    </div>
                  ) : (
                    <select
                      value=""
                      onChange={e => handleSlotChange(2, e.target.value)}
                      className="h-10 w-full cursor-pointer rounded-md border border-ink-700 bg-ink-950 px-2.5 text-base text-paper outline-none transition-colors focus:border-accent sm:h-9 sm:text-xs"
                    >
                      <option value="">Selecione o terceiro time...</option>
                      {slot3Options.map(t => (
                        <option key={t.id} value={t.id}>{teamLabels.get(t.id) || t.player_name}</option>
                      ))}
                    </select>
                  )
                ) : (
                  (() => {
                    const team = activeTeams.find(t => t.id === selectedTeams[2]);
                    const team1 = activeTeams.find(t => t.id === selectedTeams[0]);
                    const team2 = activeTeams.find(t => t.id === selectedTeams[1]);
                    if (!team || !team1) return null;
                    const transitionCost1 = calculateTeamTransitionCost(team1, team, pokemonCopies).vpCost;
                    const transitionCost2 = team2 ? calculateTeamTransitionCost(team2, team, pokemonCopies).vpCost : null;
                    return (
                      <div className="flex flex-col gap-2 rounded-md border border-ink-700 bg-ink-900 p-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                        <div className="flex min-w-0 flex-1 flex-col gap-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="truncate text-xs font-semibold text-paper">
                              {teamLabels.get(team.id) || team.player_name}
                            </span>
                            <span className="shrink-0 rounded-sm border border-ok/30 bg-ok/10 px-1.5 py-0.5 text-[10px] font-medium text-ok">
                              +{transitionCost1} VP (Slot 1)
                            </span>
                            {transitionCost2 !== null && (
                              <span className="shrink-0 rounded-sm border border-ok/30 bg-ok/10 px-1.5 py-0.5 text-[10px] font-medium text-ok">
                                +{transitionCost2} VP (Slot 2)
                              </span>
                            )}
                          </div>
                          {team.rental_code && (
                            <span className="w-fit select-all rounded-sm border border-link/25 bg-link/10 px-1.5 py-0.5 font-mono text-[10px] leading-none text-link">
                              {team.rental_code}
                            </span>
                          )}
                        </div>
                        <div className="flex shrink-0 gap-0.5">
                          {team.team.map((p, i) => (
                            <PokemonIcon
                              key={i}
                              poke={p}
                              sharingMode={getPokemonSharingMode(p, team, selectedComboTeams)}
                              setActiveTooltip={setActiveTooltip}
                            />
                          ))}
                        </div>
                      </div>
                    );
                  })()
                )}
              </div>
            )}

            {/* Times reservas possíveis (troca com custo zero) */}
            {selectedTeams[0] && selectedTeams[1] && selectedTeams[2] && (
              <div className="flex shrink-0 flex-col gap-1.5 rounded-lg border border-ok/25 bg-ink-850 p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex min-w-0 items-center gap-1.5 text-[11px] font-semibold text-paper-dim">
                    <RefreshIcon className="h-3.5 w-3.5 shrink-0 text-ok" />
                    <span className="truncate">Times reservas (troca com custo zero)</span>
                  </span>
                  <span className="shrink-0 rounded-md border border-ink-700 bg-ink-900 px-1.5 py-0.5 text-[10px] font-medium text-muted">
                    {possibleFourthTeams.length} {possibleFourthTeams.length === 1 ? 'time' : 'times'}
                  </span>
                </div>
                {possibleFourthTeams.length === 0 ? (
                  <div className="rounded-md border border-dashed border-ink-700 bg-ink-900/60 p-2 text-center text-[11px] leading-relaxed text-muted">
                    Nenhum time da reserva pode substituir os slots ativos com custo de 0 VP.
                  </div>
                ) : (
                  <div className="custom-scrollbar flex gap-2 overflow-x-auto pb-1.5">
                    {possibleFourthTeams.map((item) => {
                      return (
                        <div
                          key={item.team.id}
                          className="flex w-56 shrink-0 select-none flex-col gap-1.5 rounded-lg border border-ink-700 bg-ink-900 p-2 text-left"
                        >
                          <span className="block w-full truncate text-xs font-semibold text-paper">
                            {teamLabels.get(item.team.id) || item.team.player_name}
                          </span>
                          <div className="flex gap-0.5">
                            {item.team.team.map((p, i) => (
                              <PokemonIcon key={i} poke={p} setActiveTooltip={setActiveTooltip} />
                            ))}
                          </div>

                          <div className="mt-0.5 flex flex-col gap-1 border-t border-ink-700/60 pt-1.5">
                            <span className="text-[10px] font-medium text-muted">Trocas possíveis</span>
                            <div className="flex flex-wrap gap-1">
                              {item.replacements.map(r => (
                                <span
                                  key={r.slotIndex}
                                  className="inline-flex items-center rounded-sm border border-ok/30 bg-ok/10 px-1.5 py-0.5 text-[10px] font-semibold text-ok"
                                >
                                  S{r.slotIndex}: {r.newTotalVp} VP
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      </div>

      <AddTeamModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSave={handleSaveTeam}
      />

      <FrequencyModal
        isOpen={showAnalysisModal}
        onClose={() => setShowAnalysisModal(false)}
        pokemonFrequencies={pokemonFrequencies}
        pokemonCopies={pokemonCopies}
        setPokemonCopies={setPokemonCopies}
      />

      <CompareTeamsModal
        isOpen={showCompareModal}
        onClose={() => setShowCompareModal(false)}
        activeTeams={activeTeams}
        pokemonFrequencies={pokemonFrequencies}
        comparePokemon={comparePokemon}
        setComparePokemon={setComparePokemon}
        compareReferenceTeam={compareReferenceTeam}
        setCompareReferenceTeam={setCompareReferenceTeam}
      />

      <ViewTeamModal
        viewingTeam={viewingTeam}
        onClose={() => setViewingTeam(null)}
        deleteTeam={deleteTeam}
        onUpdateTeam={handleUpdateTeam}
      />

      {activeTooltip && (() => {
        const { name, nature, sharingMode, x, y } = activeTooltip;
        return (
          <div
            className="pointer-events-none fixed z-[9999] mb-1 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-md border border-ink-700 bg-ink-900 px-2 py-1 text-[11px] leading-none text-paper"
            style={{
              left: `${x}px`,
              top: `${y}px`,
            }}
          >
            {name || '???'} {nature && <span className="text-link">({displayNatureName(nature)})</span>}
            {sharingMode === 'identical' && <span className="ml-1 font-semibold text-ok">(Idêntico)</span>}
            {sharingMode === 'copy' && <span className="ml-1 font-semibold text-warn">(Cópia)</span>}
          </div>
        );
      })()}
    </div>
  );
}

function App() {
  return (
    <AuthGate appName="VGC My Teams">
      {({ user, logout }) => <TeamSpace user={user} onLogout={logout} />}
    </AuthGate>
  );
}

export default App
