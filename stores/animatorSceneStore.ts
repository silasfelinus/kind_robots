import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { useUserStore } from '@/stores/userStore'
import {
  addSceneInstance,
  duplicateSceneInstance,
  emptyAnimatorScene,
  readAnimatorScene,
  removeSceneInstance,
  resetSceneTransform,
  selectSceneInstance,
  setSceneTransform,
  type AnimatorScene,
  type SceneAssetId,
  type SceneTransform,
} from '@/utils/animatorScene'

export const useAnimatorSceneStore = defineStore('animatorScene', () => {
  const userStore = useUserStore()
  const owner = computed(() =>
    userStore.isAdmin ? (userStore.user?.id ?? null) : null,
  )
  const scene = ref<AnimatorScene>(emptyAnimatorScene())

  function clear() {
    scene.value = emptyAnimatorScene()
  }

  watch(owner, clear, { flush: 'sync' })

  function add(assetId: SceneAssetId) {
    if (owner.value === null) return
    scene.value = addSceneInstance(scene.value, assetId, crypto.randomUUID())
  }

  function duplicate(id: string) {
    if (owner.value === null) return
    scene.value = duplicateSceneInstance(scene.value, id, crypto.randomUUID())
  }

  function select(id: string | null) {
    if (owner.value === null) return
    scene.value = selectSceneInstance(scene.value, id)
  }

  function transform(id: string, next: SceneTransform) {
    if (owner.value === null) return
    scene.value = setSceneTransform(scene.value, id, next)
  }

  function reset(id: string) {
    if (owner.value === null) return
    scene.value = resetSceneTransform(scene.value, id)
  }

  function remove(id: string) {
    if (owner.value === null) return
    scene.value = removeSceneInstance(scene.value, id)
  }

  function restore(raw: string) {
    if (owner.value === null) return false
    const next = readAnimatorScene(raw)
    if (!next) return false
    scene.value = next
    return true
  }

  return {
    scene,
    add,
    duplicate,
    select,
    transform,
    reset,
    remove,
    restore,
    clear,
  }
})
