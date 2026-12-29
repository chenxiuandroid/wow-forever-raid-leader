import { useEffect } from 'react';
import { BriefingPhaseView } from './components/BriefingPhaseView';
import { CampDummyModal } from './components/CampDummyModal';
import { CharacterCreateView } from './components/CharacterCreateView';
import { CodexModal, CodexToastBar } from './components/CodexModal';
import { CommanderTalentModal } from './components/CommanderTalentModal';
import { GuildHallModal } from './components/GuildHallModal';
import { GuildStableModal } from './components/GuildStableModal';
import { LegendaryForgeModal } from './components/LegendaryForgeModal';
import { LootPhaseView } from './components/LootPhaseView';
import { MemberInspectModal } from './components/MemberInspectModal';
import { PrepPhaseView } from './components/PrepPhaseView';
import { PrologueView } from './components/PrologueView';
import { RaidCombatView } from './components/RaidCombatView';
import { RaidPosterModal } from './components/RaidPosterModal';
import { RouteChoiceModal } from './components/RouteChoiceModal';
import { SaveModal } from './components/SaveModal';
import { TavernGachaModal } from './components/TavernGachaModal';
import { TopHudBar } from './components/TopHudBar';
import { WeekSummaryView } from './components/WeekSummaryView';
import { WipeRecoveryView } from './components/WipeRecoveryView';
import { WorldMapModal } from './components/WorldMapModal';
import { getBundledContentPack } from './data/content';
import { useGameStore } from './stores/useGameStore';

const { pack } = getBundledContentPack();

export function App() {
  const store = useGameStore();
  const { save } = store;

  useEffect(() => {
    void store.bootstrap();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (save.campaign.phase === 'PROLOGUE') {
    return (
      <>
        <PrologueView
          availableSlots={store.availableSlots}
          onFinishPrologue={store.finishPrologue}
          onLoadExistingSlot={(slotId) => void store.loadFromSlot(slotId)}
        />
        <CodexToastBar
          toasts={store.codexToasts}
          onDismiss={store.dismissToast}
          onOpenCodex={() => store.setCodexOpen(true)}
        />
      </>
    );
  }

  if (save.campaign.phase === 'CHARACTER_CREATE') {
    return (
      <>
        <CharacterCreateView
          pack={pack}
          availableSlots={store.availableSlots}
          onStartZeroToHero={(params) => void store.completeZeroToHeroOrigin(params)}
          onComplete={(params) => void store.completeCharacterCreate(params)}
          onLoadExistingSlot={(slotId) => void store.loadFromSlot(slotId)}
        />
        <CodexToastBar
          toasts={store.codexToasts}
          onDismiss={store.dismissToast}
          onOpenCodex={() => store.setCodexOpen(true)}
        />
        <CodexModal
          open={store.codexOpen}
          entries={pack.codex}
          unlockedIds={save.profile.unlockedCodexIds}
          onClose={() => store.setCodexOpen(false)}
        />
      </>
    );
  }

  return (
    <div className="mx-auto flex min-h-screen min-h-[100dvh] max-w-[1460px] flex-col gap-2.5 px-2 py-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:gap-3 sm:px-3 sm:py-3 md:px-5">
      <TopHudBar
        save={save}
        totalCodexCount={pack.codex.length}
        serverOnline={store.serverOnline}
        serverHealth={store.serverHealth}
        onOpenCodex={() => store.setCodexOpen(true)}
        onOpenTalents={() => store.setTalentModalOpen(true)}
        onOpenGuildHall={() => store.setGuildHallOpen(true)}
        onOpenRouteChoice={() => store.setRouteModalOpen(true)}
        onOpenSaveModal={() => {
          void store.refreshSlots();
          store.setSaveModalOpen(true);
        }}
      />

      <main className="flex-1">
        {save.campaign.phase === 'PREP_RECRUIT' && (
          <PrepPhaseView
            save={save}
            pack={pack}
            activePrepEvent={store.activePrepEvent}
            lastEventBanner={store.lastEventBanner}
            selectedMemberId={store.selectedMemberId}
            chatterFeed={store.chatterFeed}
            busy={store.busy}
            onSelectMember={store.selectMember}
            onChooseBoss={store.chooseBoss}
            onAutoFillSquad={store.autoFillSquad}
            onToggleMember={store.toggleMemberInSquad}
            onInspectCandidate={store.inspectCandidate}
            onRecruitCandidate={store.recruitCandidate}
            onBuySupply={store.buySupply}
            onTriggerEvent={store.triggerPrepEvent}
            onAnswerEvent={store.answerPrepEvent}
            onEnterBriefing={store.enterBriefing}
            onInspectMember={store.openInspectMember}
            onOpenWorldMap={() => store.setWorldMapOpen(true)}
            onOpenDummyParse={store.openDummyModal}
            onOpenLegendaryForge={() => store.setLegendaryModalOpen(true)}
            onOpenStable={() => store.setStableModalOpen(true)}
            onOpenGacha={() => store.setGachaModalOpen(true)}
            onOpenRouteChoice={() => store.setRouteModalOpen(true)}
            onPromoteAct={store.promoteAct}
            onFetchFlavor={(kind, id) => void store.fetchFlavorLine(kind, id)}
          />
        )}

        {save.campaign.phase === 'RAID_BRIEFING' && (
          <BriefingPhaseView
            save={save}
            pack={pack}
            readyCheckReport={store.readyCheckReport}
            lastEventBanner={store.lastEventBanner}
            onBackToPrep={store.backToPrep}
            onChangeLootRule={store.changeLootRule}
            onChangeDifficulty={store.changeDifficulty}
            onSwapPartySlots={store.swapPartySlots}
            onToggleCoachMode={store.toggleCoachMode}
            onResetBossTutorials={store.resetCurrentBossTutorials}
            onRunReadyCheck={store.executeReadyCheck}
            onWaitReadyCheck={store.waitForReadyCheck}
            onLaunchCombat={store.launchRaidCombat}
          />
        )}

        {save.campaign.phase === 'RAID_COMBAT' && store.encounter && (
          <RaidCombatView
            encounter={store.encounter}
            gold={save.campaign.resources.gold}
            silver={save.campaign.resources.silver}
            paused={store.raidPaused}
            speed={store.raidSpeed}
            autoAssist={store.autoAssist}
            selectedMemberId={store.selectedMemberId}
            onSelectMember={store.selectMember}
            onTogglePause={store.toggleRaidPause}
            onToggleAutoAssist={store.toggleAutoAssist}
            onToggleCoachMode={store.toggleCoachMode}
            onInspectMechanic={store.inspectMechanicGuide}
            onAcknowledgeTutorial={store.acknowledgeTutorial}
            onSetSpeed={store.setRaidSpeed}
            onTick={store.tickRaid}
            onCastCommand={store.castCommanderMacro}
            onDropBeacon={store.dropWorldBeacon}
            onMarkSkull={store.markSkullTarget}
            onRescueUnit={store.rescueUnit}
            onAnswerMidEvent={store.answerMidRaidEvent}
          />
        )}

        {save.campaign.phase === 'RAID_WIPE_RECOVERY' && store.encounter && (
          <WipeRecoveryView
            encounter={store.encounter}
            weekWipes={save.campaign.currentWeekWipes}
            onRetry={store.retryBossEncounter}
            onDisband={store.disbandAfterWipe}
          />
        )}

        {save.campaign.phase === 'POST_RAID_LOOT' && store.lootLedger && (
          <LootPhaseView
            pack={pack}
            ledger={store.lootLedger}
            mvp={store.encounterMvp}
            revealed={store.lootRevealed}
            lastEventBanner={store.lastEventBanner}
            onRevealLoot={store.revealBossLoot}
            onDecideLot={store.decideAuctionLot}
            onQuickSettleAll={store.quickSettleAllAuctions}
            onConfirmDistribution={store.confirmLootAndSummarize}
          />
        )}

        {save.campaign.phase === 'WEEK_SUMMARY' && (
          <WeekSummaryView
            save={save}
            pack={pack}
            ngaPost={store.weekNgaPost}
            postRaidEvent={store.postRaidEvent}
            postRaidEventDone={store.postRaidEventDone}
            lastEventBanner={store.lastEventBanner}
            onAnswerPostEvent={store.answerPostRaidEvent}
            onOpenPoster={store.openPosterModal}
            onNextWeek={(endless) => void store.goToNextWeek(endless)}
            onStartNewSeason={() => void store.startNewSeason(true)}
          />
        )}
      </main>

      <CodexToastBar
        toasts={store.codexToasts}
        onDismiss={store.dismissToast}
        onOpenCodex={() => store.setCodexOpen(true)}
      />

      <CodexModal
        open={store.codexOpen}
        entries={pack.codex}
        unlockedIds={save.profile.unlockedCodexIds}
        onClose={() => store.setCodexOpen(false)}
      />

      <MemberInspectModal
        memberId={store.inspectedMemberId}
        save={save}
        pack={pack}
        canTreatAle={save.campaign.phase === 'PREP_RECRUIT'}
        onClose={store.closeInspectMember}
        onNavigateMember={store.openInspectMember}
        onTreatAle={store.treatAle}
        onTrainRookie={store.trainMember}
        onPurifyGear={store.purifyGear}
        onSendWhisper={(id) => {
          void store.fetchFlavorLine('whisper', id);
          store.closeInspectMember();
        }}
      />

      <WorldMapModal
        open={store.worldMapOpen}
        save={save}
        pack={pack}
        onClose={() => store.setWorldMapOpen(false)}
        onSelectBoss={store.chooseBoss}
      />

      <CommanderTalentModal
        open={store.talentModalOpen}
        save={save}
        onClose={() => store.setTalentModalOpen(false)}
        onInvest={store.investTalent}
        onReset={store.respecTalents}
      />

      <GuildHallModal
        open={store.guildHallOpen}
        save={save}
        pack={pack}
        onClose={() => store.setGuildHallOpen(false)}
        onInspectMember={store.openInspectMember}
        onSelectBoss={store.chooseBoss}
        onOpenPoster={store.openPosterModal}
      />

      <CampDummyModal
        open={store.dummyModalOpen}
        save={save}
        pack={pack}
        result={store.lastDummyParse}
        onClose={store.closeDummyModal}
        onRunParse={store.runDummyParse}
        onInspectMember={store.openInspectMember}
      />

      <LegendaryForgeModal
        open={store.legendaryModalOpen}
        save={save}
        pack={pack}
        onClose={() => store.setLegendaryModalOpen(false)}
        onAdvanceStage={store.advanceLegendary}
        onCrownHolder={store.crownLegendary}
      />

      <GuildStableModal
        open={store.stableModalOpen}
        save={save}
        onClose={() => store.setStableModalOpen(false)}
        onSelectCosmetic={store.selectCosmetic}
      />

      <RaidPosterModal
        open={store.posterModalOpen}
        save={save}
        pack={pack}
        onClose={store.closePosterModal}
      />

      <TavernGachaModal
        open={store.gachaModalOpen}
        save={save}
        pack={pack}
        lastResults={store.lastGachaResults}
        onClose={() => store.setGachaModalOpen(false)}
        onPull={store.doGachaPull}
        onTargetedRecruit={store.doTargetedRecruit}
        onInspectMember={(id) => {
          store.setGachaModalOpen(false);
          store.openInspectMember(id);
        }}
      />

      <RouteChoiceModal
        open={store.routeModalOpen}
        currentRoute={save.campaign.guildRoute}
        guildName={save.campaign.guildName}
        onClose={() => store.setRouteModalOpen(false)}
        onChooseRoute={store.selectGuildRoute}
      />

      <SaveModal
        open={store.saveModalOpen}
        save={save}
        slots={store.availableSlots}
        notice={store.saveNotice}
        busy={store.busy}
        onClose={() => store.setSaveModalOpen(false)}
        onSaveSlot={(slotId) => void store.saveToSlot(slotId)}
        onLoadSlot={(slotId) => void store.loadFromSlot(slotId)}
        onImportJson={(raw) => void store.importSaveJson(raw)}
        onStartNewSeason={(keep) => void store.startNewSeason(keep)}
      />
    </div>
  );
}
