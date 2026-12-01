<template>
  <div class="mx-auto flex w-full max-w-lg flex-col items-center gap-4 rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
    <span class="grid h-14 w-14 place-items-center rounded-full bg-rose-100 text-2xl text-rose-700">
      🔒
    </span>
    <h1 class="text-2xl font-semibold text-slate-900">Acceso denegado</h1>
    <p class="text-sm text-slate-500">
      No tienes permisos para ver esta sección. Si crees que es un error, contacta al administrador
      del banco.
    </p>
    <RouterLink
      to="/"
      class="rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700"
    >
      Volver al inicio
    </RouterLink>
  </div>
</template>
