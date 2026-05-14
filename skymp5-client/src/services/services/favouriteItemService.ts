import { MenuOpenEvent, ObjectReference, writeLogs } from "skyrimPlatform";
import { ClientListener, CombinedController, Sp } from "./clientListener";
import { Menu } from "skyrimPlatform";
import { getFavouriteItems, getInventory } from "../../sync/inventory";

export class FavouriteItemService extends ClientListener {
    private oldInventory: Array<number> = [];
    private newInventory: Array<number> = [];
    private oldFavourites: Array<[key: number, value: number]> = [];
    private newFavourites: Array<[key: number, value: number]> = [];

    constructor(private sp: Sp, private controller: CombinedController) {
        super();
        controller.on('menuOpen', (e) => {
            this.onMenuOpen(e);
        });
        controller.on('menuClose', (e) => {
            this.onMenuClose(e);
        });
    }

    private hasHotkeyChanged(): boolean {
        const toMap = (favourites: Array<[key: number, value: number]>): Map<number, number> => {
            const result = new Map<number, number>();
            for (const [itemId, hotkey] of favourites) {
                result.set(itemId, hotkey);
            }

            return result;
        };

        const oldMap = toMap(this.oldFavourites);
        const newMap = toMap(this.newFavourites);

        if (oldMap.size !== newMap.size) {
            return true;
        }

        let changed = false;
        oldMap.forEach((oldHotkey, itemId) => {
            if (changed) {
                return;
            }

            const newHotkey = newMap.get(itemId);
            if (newHotkey !== oldHotkey) {
                changed = true;
            }
        });

        return changed;
    }

    private onMenuOpen(e: MenuOpenEvent) {
        if (e.name !== Menu.Inventory && e.name !== Menu.Favorites) return;

        const player = this.sp.Game.getPlayer();
        if (!player) return;

        if (e.name === Menu.Inventory) {
            this.oldInventory = getFavouriteItems(player);
        } else if (e.name === Menu.Favorites) {
            const inventory = getInventory(<ObjectReference>player);
            this.oldFavourites = inventory.entries
                .filter((entry) => entry.hotkey !== undefined)
                .map((entry) => [entry.baseId, entry.hotkey!] as [key: number, value: number]);
        }
    }

    private onMenuClose(e: MenuOpenEvent) {
        if (e.name !== Menu.Inventory && e.name !== Menu.Favorites) return;

        const player = this.sp.Game.getPlayer();
        if (!player) return;

        if (e.name === Menu.Inventory) {
            this.newInventory = getFavouriteItems(player);

            const arraysDifferent =
                this.oldInventory.length !== this.newInventory.length ||
                this.oldInventory.some((v, i) => v !== this.newInventory[i]);

            if (arraysDifferent) {
                this.controller.emitter.emit("favouriteItemsChangedEvent");
            }
        } else if (e.name === Menu.Favorites) {
            const inventory = getInventory(<ObjectReference>player);
            this.newFavourites = inventory.entries.filter((entry) => entry.hotkey !== undefined)
                .map((entry) => [entry.baseId, entry.hotkey!] as [key: number, value: number]);

            if (this.hasHotkeyChanged()) {
                this.controller.emitter.emit("favouriteItemsChangedEvent");
            }
        }
    }
}   