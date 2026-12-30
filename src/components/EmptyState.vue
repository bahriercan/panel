<script setup>
import DuotoneIcon from './DuotoneIcon.vue'

defineProps({
  title: { type: String, required: true },
  description: { type: String, default: '' },
  icon: { type: String, default: 'folder' }
})
</script>

<template>
  <div class="card p-10 text-center">
    <div class="mx-auto w-12 h-12 rounded-xl bg-[#DCE3F0] grid place-items-center text-[#13245B]">
      <DuotoneIcon :name="icon" class="w-6 h-6" />
    </div>
    <h3 class="mt-4 font-display font-bold text-[#13245B]">{{ title }}</h3>
    <p v-if="description" class="mt-1.5 text-sm text-slate-500 max-w-md mx-auto">{{ description }}</p>
    <div class="mt-5 flex justify-center gap-2"><slot /></div>
  </div>
</template>
