import type { ComponentType } from "react";
import type { TabId } from "../Shell";
import { ChannelTab } from "./Channel";
import { DataTab } from "./DataTab";
import { DigitalTab } from "./Digital";
import { Overview } from "./Overview";
import { PricingTab } from "./Pricing";
import { ProductTab } from "./Product";
import { ProfilesTab } from "./Profiles";
import { PromoTab } from "./Promo";
import { ReportsTab } from "./Reports";
import { StrategyTab } from "./Strategy";

export const TAB_COMPONENTS: Record<TabId, ComponentType> = {
  overview: Overview,
  product: ProductTab,
  pricing: PricingTab,
  channel: ChannelTab,
  promo: PromoTab,
  digital: DigitalTab,
  profiles: ProfilesTab,
  strategy: StrategyTab,
  reports: ReportsTab,
  data: DataTab,
};
