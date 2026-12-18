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
        versionCode = 1
        versionName = "0.1.0"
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

    // 서버 주소는 ~/.gradle/gradle.properties의 PPYOK_API_BASE 또는 같은 이름의 환경 변수로 준다.
    val apiBase = (findProperty("PPYOK_API_BASE") as String?) ?: System.getenv("PPYOK_API_BASE")

    buildTypes {
        debug {
            // 에뮬레이터에서 PC의 서버(npm run dev, 포트 8787)에 붙는다.
            buildConfigField("String", "API_BASE_URL", "\"${apiBase ?: "http://10.0.2.2:8787"}\"")
        }
        release {
            buildConfigField("String", "API_BASE_URL", "\"${apiBase ?: "https://api.invalid"}\"")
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
