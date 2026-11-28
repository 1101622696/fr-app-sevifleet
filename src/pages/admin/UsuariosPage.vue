<template>
  <q-page class="q-pa-md">
    <div class="row items-center q-mb-md q-gutter-sm">
      <div class="text-h6 col">Usuarios</div>
      <q-btn outline no-caps color="primary" icon="sync" label="Sincronizar con HRO" :loading="sincronizando" @click="sincronizar" />
      <q-btn unelevated no-caps color="primary" icon="person_add" label="Nuevo" @click="abrirFormulario(null)" />
    </div>

    <q-card flat bordered class="q-mb-md">
      <q-card-section class="row q-col-gutter-sm items-center">
        <div class="col-12 col-md">
          <q-input v-model="filtros.busqueda" dense outlined clearable placeholder="Cédula, nombre o correo" debounce="400">
            <template #prepend><q-icon name="search" /></template>
          </q-input>
        </div>
        <div class="col-6 col-sm-4 col-md-2">
          <q-select v-model="filtros.rol" dense outlined clearable emit-value map-options label="Rol" :options="ROLES" />
        </div>
        <div class="col-6 col-sm-4 col-md-2">
          <q-select v-model="filtros.origen" dense outlined clearable emit-value map-options label="Origen" :options="ORIGENES" />
        </div>
        <div class="col-12 col-sm-4 col-md-auto">
          <q-btn-toggle v-model="filtros.activo" dense no-caps unelevated toggle-color="primary" color="white" text-color="dark" :options="opcionesActivo" />
        </div>
      </q-card-section>
    </q-card>

    <q-table
      v-model:pagination="paginacion"
      flat
      bordered
      row-key="id"
      :rows="filas"
      :columns="columnas"
      :loading="cargando"
      :rows-per-page-options="[20, 50, 100]"
      no-data-label="No hay usuarios con estos filtros"
      @request="alPedir"
    >
      <template #body-cell-nombre="{ row }">
        <q-td>
          <div class="text-weight-medium">
            {{ row.nombre }}
            <q-badge v-if="row.rol === 'administrador'" color="primary" label="Admin" class="q-ml-xs" />
            <q-badge v-if="!row.activo" color="grey" :label="row.desactivadoManual ? 'Desactivado' : 'Inactivo (HRO)'" class="q-ml-xs" />
          </div>
          <div class="text-caption text-grey-7">{{ row.cargo ?? '' }}{{ row.nombreGrupo ? ` · ${row.nombreGrupo}` : '' }}</div>
        </q-td>
      </template>
      <template #body-cell-acceso="{ row }">
        <q-td>
          <div>{{ row.ultimoLoginEn ? fechaHora(row.ultimoLoginEn) : 'Nunca ha entrado' }}</div>
          <div v-if="row.debeCambiarPassword" class="text-caption text-orange-9">Debe cambiar la contraseña</div>
        </q-td>
      </template>
      <template #body-cell-acciones="{ row }">
        <q-td class="text-right">
          <q-btn flat dense round icon="more_vert">
            <q-menu auto-close>
              <q-list dense style="min-width: 220px">
                <q-item clickable @click="abrirFormulario(row)">
                  <q-item-section avatar><q-icon name="edit" /></q-item-section>
                  <q-item-section>Editar</q-item-section>
                </q-item>
                <q-item clickable @click="restablecer(row)">
                  <q-item-section avatar><q-icon name="lock_reset" /></q-item-section>
                  <q-item-section>Restablecer contraseña</q-item-section>
                </q-item>
                <q-item clickable :to="{ path: '/admin/preoperacionales', query: { busqueda: row.cedula, ...RANGOS.mes() } }">
                  <q-item-section avatar><q-icon name="fact_check" /></q-item-section>
                  <q-item-section>Sus preoperacionales</q-item-section>
                </q-item>
                <q-separator />
                <q-item clickable @click="cambiarActivo(row)">
                  <q-item-section avatar><q-icon :name="row.activo ? 'block' : 'check_circle'" :color="row.activo ? 'negative' : 'positive'" /></q-item-section>
                  <q-item-section>{{ row.activo ? 'Desactivar' : 'Activar' }}</q-item-section>
                </q-item>
              </q-list>
            </q-menu>
          </q-btn>
        </q-td>
      </template>
    </q-table>

    <!-- Crear / editar -->
    <q-dialog v-model="dialogo">
      <q-card style="width: 480px; max-width: 95vw">
        <q-card-section class="text-h6">{{ editando ? 'Editar usuario' : 'Nuevo usuario' }}</q-card-section>
        <q-banner v-if="editando?.origen === 'rrhh_api'" dense class="bg-blue-1 q-mx-md">
          Viene de HRO: la próxima sincronización puede sobrescribir nombre, correo y teléfono.
        </q-banner>
        <q-form @submit.prevent="guardar">
          <q-card-section class="q-gutter-md">
            <q-input
              v-if="!editando"
              v-model="form.cedula"
              outlined
              label="Cédula"
              inputmode="numeric"
              maxlength="15"
              :rules="[(v) => /^\d{5,15}$/.test(String(v ?? '').replace(/\D/g, '')) || 'Cédula inválida']"
            />
            <q-input v-model="form.nombre" outlined label="Nombre completo" maxlength="150" :rules="[(v) => !!v?.trim() || 'Obligatorio']" />
            <q-input v-model="form.email" outlined type="email" label="Correo (opcional)" />
            <q-input v-model="form.telefono" outlined label="Teléfono (opcional)" maxlength="20" />
            <q-select v-model="form.rol" outlined emit-value map-options label="Rol" :options="ROLES" />
            <div v-if="!editando" class="text-caption text-grey-7">La contraseña inicial es la cédula; al entrar por primera vez deberá cambiarla.</div>
          </q-card-section>
          <q-card-actions align="right">
            <q-btn v-close-popup flat no-caps label="Cancelar" />
            <q-btn type="submit" unelevated no-caps color="primary" label="Guardar" :loading="guardando" />
          </q-card-actions>
        </q-form>
      </q-card>
    </q-dialog>

    <!-- Resultado HRO -->
    <q-dialog v-model="dialogoHro">
      <q-card v-if="resultadoHro" style="width: 480px; max-width: 95vw">
        <q-card-section class="text-h6">Sincronización con HRO</q-card-section>
        <q-list dense>
          <q-item v-for="f in filasHro" :key="f.clave">
            <q-item-section>{{ f.texto }}</q-item-section>
            <q-item-section side class="text-weight-medium">{{ resultadoHro[f.clave] ?? 0 }}</q-item-section>
          </q-item>
        </q-list>
        <q-card-section v-if="resultadoHro.errores?.length">
          <div class="text-subtitle2 text-negative">Errores ({{ resultadoHro.errores.length }})</div>
          <div v-for="e in resultadoHro.errores" :key="e.cedula" class="text-caption">{{ e.cedula }}: {{ e.error }}</div>
        </q-card-section>
        <q-card-actions align="right"><q-btn v-close-popup flat no-caps label="Cerrar" /></q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useQuasar } from 'quasar'
import { api } from 'src/services/api'
import { useAuthStore } from 'src/stores/auth'
import useTablaServidor, { crearFiltros } from 'src/composables/useTablaServidor'
import { RANGOS } from 'src/utils/admin'
import { fechaHora } from 'src/utils/formato'
import { mensajeDeError } from 'src/utils/errores'

const $q = useQuasar()
const auth = useAuthStore()

const ROLES = [
  { label: 'Conductor', value: 'conductor' },
  { label: 'Administrador', value: 'administrador' },
]
const ORIGENES = [
  { label: 'HRO', value: 'rrhh_api' },
  { label: 'Manual', value: 'manual' },
]
const opcionesActivo = [
  { label: 'Activos', value: 'true' },
  { label: 'Inactivos', value: 'false' },
  { label: 'Todos', value: 'todos' },
]

const filtros = crearFiltros({ busqueda: '', rol: null, origen: null, activo: 'true' })
const { filas, cargando, paginacion, cargar, alPedir } = useTablaServidor('/usuarios', filtros)

const columnas = [
  { name: 'cedula', label: 'Cédula', field: 'cedula', align: 'left' },
  { name: 'nombre', label: 'Nombre', field: 'nombre', align: 'left' },
  { name: 'contacto', label: 'Correo / teléfono', field: (r) => [r.email, r.telefono].filter(Boolean).join(' · ') || '—', align: 'left' },
  { name: 'origen', label: 'Origen', field: 'origen', format: (v) => (v === 'rrhh_api' ? 'HRO' : 'Manual'), align: 'left' },
  { name: 'acceso', label: 'Último ingreso', field: 'ultimoLoginEn', align: 'left' },
  { name: 'acciones', label: '', field: 'id' },
]

// --- Crear / editar ---
const dialogo = ref(false)
const guardando = ref(false)
const editando = ref(null)
const form = ref({})

const abrirFormulario = (usuario) => {
  editando.value = usuario
  form.value = usuario
    ? { nombre: usuario.nombre, email: usuario.email ?? '', telefono: usuario.telefono ?? '', rol: usuario.rol }
    : { cedula: '', nombre: '', email: '', telefono: '', rol: 'conductor' }
  dialogo.value = true
}

const guardar = async () => {
  guardando.value = true
  const cuerpo = { ...form.value, nombre: form.value.nombre.trim(), email: form.value.email?.trim() || null, telefono: form.value.telefono?.trim() || null }
  try {
    if (editando.value) {
      await api.put(`/usuarios/${editando.value.id}`, cuerpo)
    } else {
      await api.post('/usuarios', { ...cuerpo, cedula: String(cuerpo.cedula).replace(/\D/g, '') })
    }
    dialogo.value = false
    $q.notify({ type: 'positive', message: editando.value ? 'Usuario actualizado' : 'Usuario creado. Su contraseña inicial es la cédula.' })
    cargar()
  } catch (e) {
    $q.notify({ type: 'negative', message: mensajeDeError(e, 'No se pudo guardar') })
  } finally {
    guardando.value = false
  }
}

// --- Acciones ---
const restablecer = (u) => {
  $q.dialog({
    title: 'Restablecer contraseña',
    message: `La contraseña de ${u.nombre} volverá a ser su cédula y deberá cambiarla al entrar. Se cerrarán sus sesiones abiertas.`,
    cancel: { label: 'Cancelar', flat: true },
    ok: { label: 'Restablecer', color: 'primary' },
  }).onOk(async () => {
    try {
      await api.patch(`/usuarios/${u.id}/restablecer-password`, {})
      $q.notify({ type: 'positive', message: 'Contraseña restablecida a la cédula' })
      cargar()
    } catch (e) {
      $q.notify({ type: 'negative', message: mensajeDeError(e) })
    }
  })
}

const cambiarActivo = (u) => {
  if (u.id === auth.usuario?.id && u.activo) {
    $q.notify({ type: 'warning', message: 'No puedes desactivarte a ti mismo' })
    return
  }
  const activar = !u.activo
  $q.dialog({
    title: activar ? 'Activar usuario' : 'Desactivar usuario',
    message: activar
      ? `${u.nombre} podrá volver a entrar.`
      : `${u.nombre} no podrá entrar y se cerrarán sus sesiones. La sincronización con HRO no lo reactivará.`,
    cancel: { label: 'Cancelar', flat: true },
    ok: { label: activar ? 'Activar' : 'Desactivar', color: activar ? 'positive' : 'negative' },
  }).onOk(async () => {
    try {
      await api.patch(`/usuarios/${u.id}/${activar ? 'activar' : 'desactivar'}`)
      cargar()
    } catch (e) {
      $q.notify({ type: 'negative', message: mensajeDeError(e) })
    }
  })
}

// --- HRO ---
const sincronizando = ref(false)
const dialogoHro = ref(false)
const resultadoHro = ref(null)
const filasHro = [
  { clave: 'totalHRO', texto: 'Empleados en HRO' },
  { clave: 'conducen', texto: 'Que conducen' },
  { clave: 'creados', texto: 'Creados' },
  { clave: 'actualizados', texto: 'Actualizados' },
  { clave: 'reactivados', texto: 'Reactivados' },
  { clave: 'desactivados', texto: 'Desactivados (ya no están en HRO)' },
  { clave: 'sinCambios', texto: 'Sin cambios' },
  { clave: 'omitidosManual', texto: 'Omitidos (creados a mano)' },
  { clave: 'duplicadosEnHRO', texto: 'Cédulas repetidas en HRO' },
  { clave: 'sinCedula', texto: 'Sin cédula en HRO' },
  { clave: 'emailsDescartadosPorDuplicado', texto: 'Correos descartados por repetidos' },
]

const sincronizar = async () => {
  sincronizando.value = true
  try {
    const { data } = await api.post('/usuarios/sincronizar-hro', null, { timeout: 5 * 60 * 1000 })
    resultadoHro.value = data
    dialogoHro.value = true
    cargar()
  } catch (e) {
    $q.notify({ type: 'negative', message: mensajeDeError(e, 'No se pudo sincronizar con HRO') })
  } finally {
    sincronizando.value = false
  }
}

onMounted(() => cargar())

defineOptions({ name: 'UsuariosPage' })
</script>
