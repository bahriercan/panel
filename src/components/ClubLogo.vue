<script setup>
import headerLogoUrl from '../assets/club-logo-header.png'
import navyLogoUrl from '../assets/club-logo-navy.png'

defineProps({
  variant: { type: String, default: 'header' }, // 'header' (#13245B zemin üstü şeffaf beyaz/buz mavisi) | 'navy' (açık zemin üstü şeffaf lacivert)
  sizeClass: { type: String, default: 'h-[42px] w-auto' }
})
</script>

<template>
  <img
    :src="variant === 'navy' ? navyLogoUrl : headerLogoUrl"
    :class="sizeClass"
    alt="GAÜ Teknoloji Kulübü Logosu"
    decoding="async"
  />
</template>
