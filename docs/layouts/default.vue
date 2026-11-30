<script setup lang="ts">
/**
 * 覆盖 Press 主题的 default 布局，仅增加页面切换过渡。
 * 其余结构（<Layout> + <RouterView>）与主题原生保持一致。
 */
import { useRoute } from 'vue-router'

const route = useRoute()
</script>

<template>
  <Layout>
    <Transition name="page" mode="out-in">
      <RouterView :key="route.path" />
    </Transition>
  </Layout>
</template>

<style>
/* 页面切换：淡入 + 轻微上移，克制不花哨 */
.page-enter-active,
.page-leave-active {
  transition:
    opacity 0.22s cubic-bezier(0.22, 1, 0.36, 1),
    transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
}
.page-enter-from {
  opacity: 0;
  transform: translateY(10px);
}
.page-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

@media (prefers-reduced-motion: reduce) {
  .page-enter-active,
  .page-leave-active {
    transition: none;
  }
  .page-enter-from,
  .page-leave-to {
    transform: none;
  }
}
</style>
