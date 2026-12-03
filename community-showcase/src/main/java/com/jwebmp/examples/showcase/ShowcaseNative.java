package com.jwebmp.examples.showcase;

import com.guicedee.nativeimage.GuiceNativeConfiguration;
import com.guicedee.nativeimage.GuiceNativeRegistration;

public final class ShowcaseNative implements GuiceNativeConfiguration {
    @Override
    public void configure(GuiceNativeRegistration registration) {
        registration.reflect(Showcase.class, ShowcaseRoutes.class);
    }
}
