import { MenuOpenEvent, writeLogs } from "skyrimPlatform";
import { ClientListener, CombinedController, Sp } from "./clientListener";
import { Menu } from "skyrimPlatform";
import { getFavouriteItems } from "../../sync/inventory";

export class FavouriteItemService extends ClientListener {
    private oldFavouriteItems: Array<number> = [];
    private newFavouriteItems: Array<number> = [];

    constructor(private sp: Sp, private controller: CombinedController) {
        super();
        controller.on('menuOpen', (e) => this.onMenuOpen(e));
        controller.on('menuClose', (e) => this.onMenuClose(e));
    }

    private onMenuOpen(e: MenuOpenEvent) {
        if (e.name !== Menu.Inventory) return;

        const player = this.sp.Game.getPlayer();
        if (player) {
            this.oldFavouriteItems = getFavouriteItems(player);
        }
    }

    private onMenuClose(e: MenuOpenEvent) {
        if (e.name !== Menu.Inventory) return;

        const player = this.sp.Game.getPlayer();
        if (player) {
            this.newFavouriteItems = getFavouriteItems(player);
        }

        const arraysDifferent =
            this.oldFavouriteItems.length !== this.newFavouriteItems.length ||
            this.oldFavouriteItems.some((v, i) => v !== this.newFavouriteItems[i]);

        if (arraysDifferent) {
            this.controller.emitter.emit("favouriteItemsChangedEvent");
        }
    }
}