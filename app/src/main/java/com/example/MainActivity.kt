package com.example

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.LayoutDirection
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import com.example.ai.FirebaseInitializer
import com.example.ui.StudioScreen
import com.example.ui.StudioViewModel
import com.example.ui.TemplateSelectionScreen
import com.example.ui.VoiceOverStudioScreen
import com.example.ui.theme.MarketingStudioTheme
import kotlinx.serialization.Serializable

@Serializable
data object TemplateSelectionRoute

@Serializable
data object StudioEditorRoute

@Serializable
data object VoiceOverStudioRoute

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()

        val launchIntent = intent
        setContent {
            // Defer Firebase & App Check initialization off the main thread until after initial UI composition
            LaunchedEffect(Unit) {
                FirebaseInitializer.ensureInitialized(applicationContext, launchIntent)
            }

            CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Rtl) {
                MarketingStudioTheme {
                    val navController = rememberNavController()
                    val studioViewModel: StudioViewModel = viewModel()

                    NavHost(
                        navController = navController,
                        startDestination = TemplateSelectionRoute
                    ) {
                        composable<TemplateSelectionRoute> {
                            TemplateSelectionScreen(
                                viewModel = studioViewModel,
                                onContinueToStudio = {
                                    navController.navigate(StudioEditorRoute) {
                                        launchSingleTop = true
                                    }
                                },
                                onOpenVoiceOverStudio = {
                                    navController.navigate(VoiceOverStudioRoute) {
                                        launchSingleTop = true
                                    }
                                }
                            )
                        }
                        composable<StudioEditorRoute> {
                            StudioScreen(
                                viewModel = studioViewModel,
                                onChangeTemplate = {
                                    navController.popBackStack()
                                },
                                onOpenVoiceOverStudio = {
                                    navController.navigate(VoiceOverStudioRoute) {
                                        launchSingleTop = true
                                    }
                                }
                            )
                        }
                        composable<VoiceOverStudioRoute> {
                            VoiceOverStudioScreen(
                                viewModel = studioViewModel,
                                onNavigateBack = {
                                    navController.popBackStack()
                                },
                                onChangeTemplate = {
                                    navController.popBackStack(TemplateSelectionRoute, inclusive = false)
                                }
                            )
                        }
                    }
                }
            }
        }
    }
}
