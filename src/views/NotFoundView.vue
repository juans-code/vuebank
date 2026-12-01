<template>
  <div class="mx-auto flex w-full max-w-lg flex-col items-center gap-4 rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
    <p class="text-5xl font-bold text-slate-300">404</p>
    <h1 class="text-2xl font-semibold text-slate-900">Página no encontrada</h1>
    <p class="text-sm text-slate-500">
      La ruta que buscaste no existe o fue movida.
    </p>
    <RouterLink
      to="/"
      class="rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700"
    >
      Ir al inicio
    </RouterLink>
  </div>
</template>
