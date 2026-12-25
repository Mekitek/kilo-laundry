/** Starts the app. When a file of it does not arrive, the loading screen says so and offers to try again. */
export async function openApp(load: () => Promise<unknown>, page: { dataset: Record<string, string | undefined> }) {
  try {
    await load()
  } catch (error) {
    page.dataset.muat = 'gagal'
    page.dataset.sebab = String(error)
    throw error
  }
}
