import groovy.json.JsonSlurper

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
}

val firebaseClientFile = rootProject.layout.projectDirectory.file("../firebase-applet-config.json")
val firebaseClient = providers.fileContents(firebaseClientFile).asText.orNull?.let {
    JsonSlurper().parseText(it) as Map<*, *>
}.orEmpty()

fun publicConfiguration(name: String, fallback: String = ""): String =
    (providers.gradleProperty(name).orElse(providers.environmentVariable(name)).orNull ?: fallback).trim()
        .also { require(it.none { char -> char in "\r\n\t" }) { "$name must be a single value." } }
        .replace("\\", "\\\\").replace("\"", "\\\"").let { "\"$it\"" }

android {
    namespace = "com.attaieproperties.v2"
    compileSdk = 35
    defaultConfig {
        applicationId = "com.attaieproperties.v2"
        minSdk = 24
        targetSdk = 35
        versionCode = 1
        versionName = "0.1.0"
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
        buildConfigField("String", "WEBSITE_HOME_URL", publicConfiguration("ATTAIE_WEBSITE_HOME_URL", "https://attaieproperties.com/"))
        buildConfigField("String", "CUSTOMER_API_BASE_URL", publicConfiguration("ATTAIE_CUSTOMER_API_BASE_URL", "https://attaieproperties.com/customer-api/v1"))
        buildConfigField("String", "FIREBASE_WEB_API_KEY", publicConfiguration("ATTAIE_FIREBASE_WEB_API_KEY", firebaseClient["apiKey"] as? String ?: ""))
        buildConfigField("String", "FIREBASE_PROJECT_ID", publicConfiguration("ATTAIE_FIREBASE_PROJECT_ID", firebaseClient["projectId"] as? String ?: ""))
    }
    buildFeatures { compose = true; buildConfig = true }
    sourceSets.getByName("debug").assets.srcDir("../../docs/previews/gallery-studio/photos")
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
    kotlinOptions { jvmTarget = "17" }
}
dependencies {
    val composeBom = platform("androidx.compose:compose-bom:2024.12.01")
    implementation(composeBom)
    implementation("androidx.activity:activity-compose:1.9.3")
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.browser:browser:1.8.0")
    implementation("androidx.webkit:webkit:1.12.1")
    implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.8.7")
    implementation("androidx.lifecycle:lifecycle-runtime-compose:2.8.7")
    implementation("androidx.lifecycle:lifecycle-viewmodel-ktx:2.8.7")
    implementation("androidx.lifecycle:lifecycle-viewmodel-savedstate:2.8.7")
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.ui:ui-tooling-preview")
    implementation("androidx.compose.foundation:foundation")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.material:material-icons-extended")
    implementation("com.squareup.okhttp3:okhttp:4.12.0")
    implementation("io.coil-kt:coil-compose:2.7.0")
    debugImplementation("androidx.compose.ui:ui-tooling")
    debugImplementation("androidx.compose.ui:ui-test-manifest")
    androidTestImplementation(composeBom)
    androidTestImplementation("androidx.compose.ui:ui-test-junit4")
    androidTestImplementation("androidx.test.ext:junit:1.2.1")
    // Newer Android builds no longer expose the reflective InputManager method used by older Espresso.
    androidTestImplementation("androidx.test.espresso:espresso-core:3.7.0")
    testImplementation("junit:junit:4.13.2")
    testImplementation("org.json:json:20240303")
    testImplementation("org.jetbrains.kotlinx:kotlinx-coroutines-test:1.9.0")
}
