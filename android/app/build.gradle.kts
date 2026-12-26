import org.jetbrains.kotlin.gradle.dsl.JvmTarget

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "kr.bbok.ppyok"
    compileSdk = 36

    defaultConfig {
        applicationId = "kr.bbok.ppyok"
        minSdk = 26
        targetSdk = 36
        // 스토어에 올릴 때마다 커져야 한다. 출시 워크플로가 실행 번호를 넣는다.
        versionCode = System.getenv("PPYOK_VERSION_CODE")?.toIntOrNull() ?: 4
        versionName = "1.4.0"
        buildConfigField("String", "PRIVACY_URL", "\"https://bbok-alarm.vercel.app/privacy.html\"")
    }

    buildFeatures {
        buildConfig = true
    }

    // 서명 정보는 저장소에 넣지 않는다. ~/.gradle/gradle.properties 또는 환경 변수로 준다.
    val storeFilePath = (findProperty("PPYOK_STORE_FILE") as String?) ?: System.getenv("PPYOK_STORE_FILE")
    signingConfigs {
        if (storeFilePath != null) {
            create("release") {
                storeFile = file(storeFilePath)
                storePassword = (findProperty("PPYOK_STORE_PASSWORD") as String?) ?: System.getenv("PPYOK_STORE_PASSWORD")
                keyAlias = (findProperty("PPYOK_KEY_ALIAS") as String?) ?: System.getenv("PPYOK_KEY_ALIAS")
                keyPassword = (findProperty("PPYOK_KEY_PASSWORD") as String?) ?: System.getenv("PPYOK_KEY_PASSWORD")
            }
        }
    }

    buildTypes {
        release {
            signingConfigs.findByName("release")?.let { signingConfig = it }
            isMinifyEnabled = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"))
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

kotlin {
    compilerOptions {
        jvmTarget.set(JvmTarget.JVM_17)
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.15.0")
}
