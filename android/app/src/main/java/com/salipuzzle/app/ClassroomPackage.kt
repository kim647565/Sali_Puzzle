package com.salipuzzle.app

import android.graphics.Bitmap
import android.util.Base64
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.*
import com.facebook.react.uimanager.ViewManager
import java.io.*
import java.net.*
import java.util.concurrent.*
import java.util.concurrent.atomic.AtomicInteger

class ClassroomPackage : ReactPackage {
  override fun createNativeModules(context: ReactApplicationContext): List<NativeModule> =
    listOf(ClassroomModule(context))
  override fun createViewManagers(context: ReactApplicationContext): List<ViewManager<*, *>> = emptyList()
}

private const val PORT = 38456
private const val LIMIT = 8 * 1024 * 1024

private fun Socket.readFrame(): String {
  val input = DataInputStream(getInputStream())
  val size = input.readInt()
  require(size in 1..LIMIT)
  return String(ByteArray(size).also { input.readFully(it) }, Charsets.UTF_8)
}

private fun Socket.sendFrame(value: String) {
  val data = value.toByteArray(Charsets.UTF_8)
  require(data.size in 1..LIMIT)
  DataOutputStream(getOutputStream()).apply { writeInt(data.size); write(data); flush() }
}

class ClassroomModule(private val context: ReactApplicationContext) :
  ReactContextBaseJavaModule(context) {
  override fun getName() = "SaliClassroom"
  private val pool = Executors.newFixedThreadPool(8)
  private val slots = Semaphore(16)
  private val replies = ConcurrentHashMap<Int, CompletableFuture<String>>()
  private val sequence = AtomicInteger()
  @Volatile private var server: ServerSocket? = null

  @ReactMethod fun addresses(promise: Promise) {
    try {
      val result = Arguments.createArray()
      NetworkInterface.getNetworkInterfaces().toList().filter { it.isUp }.forEach { network ->
        network.inetAddresses.toList().filter { it is Inet4Address && it.isSiteLocalAddress }
          .forEach { result.pushString(it.hostAddress) }
      }
      promise.resolve(result)
    } catch (e: Exception) { promise.reject("NETWORK", e) }
  }

  @Synchronized @ReactMethod fun start(ip: String, promise: Promise) {
    try {
      stop()
      val address = InetAddress.getByName(ip)
      require(address.isSiteLocalAddress && NetworkInterface.getByInetAddress(address) != null)
      val listener = ServerSocket(PORT, 32, address)
      server = listener
      Thread({
        while (server === listener) {
          val client = try { listener.accept() } catch (_: IOException) { break }
          if (!client.inetAddress.isSiteLocalAddress || !slots.tryAcquire()) {
            client.close()
            continue
          }
          pool.execute {
            val id = sequence.incrementAndGet()
            try {
              client.use {
                it.soTimeout = 6000
                val message = it.readFrame()
                val future = CompletableFuture<String>()
                replies[id] = future
                if (server !== listener) return@use
                context.emitDeviceEvent("SaliFrame", Arguments.createMap().apply {
                  putInt("id", id)
                  putString("body", message)
                })
                it.sendFrame(future.get(15, TimeUnit.SECONDS))
              }
            } catch (_: Exception) {
              // Disconnected clients retry on their next foreground sync.
            } finally { replies.remove(id); slots.release() }
          }
        }
      }, "SaliClassroom").start()
      promise.resolve(null)
    } catch (e: Exception) { promise.reject("HOST", e) }
  }

  @ReactMethod fun respond(id: Int, message: String) {
    replies[id]?.complete(message)
  }

  @Synchronized @ReactMethod fun stop() {
    val old = server
    server = null
    old?.close()
    replies.values.forEach { it.cancel(false) }
  }

  @ReactMethod fun exchange(ip: String, message: String, promise: Promise) {
    pool.execute {
      try {
        require(ip.matches(Regex("[0-9.]{7,15}")))
        val address = InetAddress.getByName(ip)
        require(address is Inet4Address && address.isSiteLocalAddress)
        Socket().use {
          it.connect(InetSocketAddress(address, PORT), 3500)
          it.soTimeout = 18000
          it.sendFrame(message)
          promise.resolve(it.readFrame())
        }
      } catch (e: Exception) { promise.reject("OFFLINE", e) }
    }
  }

  @ReactMethod fun qr(bits: String, size: Int, promise: Promise) {
    try {
      require(size in 21..177 && bits.length == size * size)
      val side = size + 8
      val bmp = Bitmap.createBitmap(side, side, Bitmap.Config.ARGB_8888)
      bmp.eraseColor(android.graphics.Color.WHITE)
      bits.forEachIndexed { i, c ->
        if (c == '1') bmp.setPixel(4 + i % size, 4 + i / size, android.graphics.Color.BLACK)
      }
      val out = ByteArrayOutputStream()
      Bitmap.createScaledBitmap(bmp, side * 8, side * 8, false).compress(Bitmap.CompressFormat.PNG, 100, out)
      promise.resolve("data:image/png;base64," + Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP))
    } catch (e: Exception) { promise.reject("QR", e) }
  }

  override fun invalidate() {
    stop()
    pool.shutdownNow()
    super.invalidate()
  }
}
