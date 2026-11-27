import { createRouter, createWebHashHistory } from "vue-router";
import BeanDetail from "./views/BeanDetail.vue";
import BeanEdit from "./views/BeanEdit.vue";
import BeansView from "./views/BeansView.vue";
import FillView from "./views/FillView.vue";
import FreezerView from "./views/FreezerView.vue";
import NoteEdit from "./views/NoteEdit.vue";
import NotesView from "./views/NotesView.vue";
import ScanView from "./views/ScanView.vue";
import SettingsView from "./views/SettingsView.vue";
import TubeView from "./views/TubeView.vue";

export const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: "/", redirect: "/freezer" },
    { path: "/freezer", component: FreezerView, meta: { tab: "freezer" } },
    { path: "/freezer/fill", component: FillView, meta: { tab: "freezer", form: true } },
    { path: "/freezer/:id", component: TubeView, meta: { tab: "freezer" } },
    { path: "/beans", component: BeansView, meta: { tab: "beans" } },
    { path: "/beans/scan", component: ScanView, meta: { tab: "beans", form: true } },
    { path: "/beans/new", component: BeanEdit, meta: { tab: "beans", form: true } },
    { path: "/beans/:id", component: BeanDetail, meta: { tab: "beans" } },
    { path: "/beans/:id/edit", component: BeanEdit, meta: { tab: "beans", form: true } },
    { path: "/notes", component: NotesView, meta: { tab: "notes" } },
    { path: "/notes/:id", component: NoteEdit, meta: { tab: "notes", form: true } },
    { path: "/settings", component: SettingsView, meta: { tab: "settings" } },
    { path: "/:rest(.*)*", redirect: "/freezer" },
  ],
  scrollBehavior: (_to, _from, saved) => saved ?? { top: 0 },
});
