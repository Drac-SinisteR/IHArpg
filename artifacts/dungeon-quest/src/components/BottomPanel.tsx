import { setCraftingNavTarget, type CraftingNavTarget } from '@/lib/craftingNavStore';
import { type Tab } from '@/game/tabs';

import { EventsTab }    from './EventsTab';
import { MarketTab }    from './MarketTab';
import { TradeTab }     from './TradeTab';
import { InventoriumTab } from './InventoriumTab';

import { AtlasTab }          from './tabs/AtlasTab';
import { HuntersDbTab }      from './tabs/HuntersDbTab';
import { ShopTab }           from './tabs/ShopTab';
import { LogsTab }           from './tabs/LogsTab';
import { BeyondTab }         from './tabs/BeyondTab';
import { GuideTab }          from './tabs/GuideTab';
import { SkyFortressTab }    from './tabs/SkyFortressTab';
import { UpdatesTab }        from './tabs/UpdatesTab';
import { ZoneTowerTab }      from './tabs/ZoneTowerTab';
import { GatheringTowerTab } from './tabs/GatheringTowerTab';
import { SoulsTab }          from './tabs/SoulsTab';
import { StatusTab }         from './tabs/StatusTab';
import { SkillsTab }         from './tabs/SkillsTab';
import { TitlesTab }         from './tabs/TitlesTab';
import { CraftingTab }       from './tabs/CraftingTab';
import { EnchantPane }       from './tabs/EnchantPane';
import { PremiumTab }        from './tabs/PremiumTab';
import { BoardsTab }         from './tabs/BoardsTab';
import { DevAdminTab }       from './tabs/DevAdminTab';

export function BottomPanel({ activeTab, onTabChange }: { activeTab: Tab; onTabChange: (t: Tab) => void }) {
  return (
    <div className="bottom-panel-outer border-t border-border bg-card/95 backdrop-blur-sm flex-shrink-0 flex flex-col">
      <div className="bottom-panel-content px-4 py-2.5">

        {activeTab === '📅 Events'          && <EventsTab />}
        {activeTab === '🗺 Atlas'            && <AtlasTab />}
        {activeTab === '🏹 Hunter\'s DB'    && <HuntersDbTab />}
        {activeTab === '🏪 Shop'             && <ShopTab />}
        {activeTab === '📋 Logs'             && <LogsTab />}
        {activeTab === '🌌 The Beyond'       && <BeyondTab />}
        {activeTab === '📘 Guide'            && <GuideTab />}
        {activeTab === '🏰 Sky Fortress'     && <SkyFortressTab />}

        {activeTab === '🎒 Inventorium' && (
          <InventoriumTab
            onNavigateToCrafting={(target: CraftingNavTarget) => {
              setCraftingNavTarget(target);
              onTabChange('⚒ Crafting');
            }}
          />
        )}

        {activeTab === '⚒ Crafting'         && <CraftingTab />}
        {activeTab === '✨ Enchant'          && <EnchantPane />}
        {activeTab === '🏬 Market'           && <MarketTab />}
        {activeTab === '🤝 Trading'          && <TradeTab />}
        {activeTab === '📰 Updates'          && <UpdatesTab />}
        {activeTab === '🏰 Zone Tower'       && <ZoneTowerTab />}
        {activeTab === '🌿 Gathering Tower'  && <GatheringTowerTab />}
        {activeTab === '💀 Souls'            && <SoulsTab />}
        {activeTab === '📊 Status'           && <StatusTab />}
        {activeTab === '⚔ Skills'           && <SkillsTab />}
        {activeTab === '🏅 Boards'           && <BoardsTab />}
        {activeTab === '🏆 Titles'           && <TitlesTab />}
        {activeTab === '💎 Premium'          && <PremiumTab />}
        {activeTab === '🛠 Dev Admin'        && <DevAdminTab />}

      </div>
    </div>
  );
}
