<script setup lang="ts">
import type { CityNumbers } from '@/engine/city/city-view.ts'

/** For developers only. It appears when the address ends with ?measure and never for visitors. */
defineProps<{ numbers: CityNumbers }>()
</script>

<template>
  <pre
    class="pointer-events-none rounded-lg bg-black/70 px-3 py-2 text-xs leading-5 text-white"
    dir="ltr"
    data-testid="numbers"
    >{{ numbers.renderer }}
{{ numbers.framesPerSecond }} FPS, slowest {{ numbers.slowestFrame }} ms, graphics {{
      numbers.graphicsTime.toFixed(1)
    }} ms
{{ numbers.drawCalls }} draw calls, {{ Math.round(numbers.triangles / 1000) }}k triangles
{{ numbers.tiles }} tiles, {{ numbers.vehicles }} vehicles, sharpness {{
      numbers.sharpness.toFixed(1)
    }}, detail {{ numbers.detail.toFixed(1) }}</pre>
</template>
