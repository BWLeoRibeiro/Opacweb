"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Music } from "lucide-react";
import { InstagramIcon, TikTokIcon, YoutubeIcon } from "@/components/icons/SocialIcons";
import { motion, useInView } from "motion/react";
import { useRef } from "react";

export default function ContactCTA() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });

  return (
    <motion.div
      ref={ref}
      className="py-20 padding-global mt-20"
      initial={{ opacity: 0 }}
      animate={isInView ? { opacity: 1 } : { opacity: 0 }}
      transition={{ duration: 0.8, ease: "easeOut" }}
    >
      <div className="container mx-auto ">
        <div className="text-center md:mb-16">
          <motion.h2
            className="heading-3  text-white mb-8"
            initial={{ opacity: 0, y: 20 }}
            animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
            transition={{ duration: 0.6, delay: 0.2, ease: "easeOut" }}
          >
            Follow the Frequency.
          </motion.h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto">
            {/* Instagram */}
            <motion.div
              initial={{ opacity: 0, y: 40, scale: 0.95 }}
              animate={isInView ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 40, scale: 0.95 }}
              transition={{ duration: 0.8, delay: 0.4, ease: "easeOut" }}
            >
              <a
                href="https://www.instagram.com/opac.__/"
                target="_blank"
                rel="noopener noreferrer"
                className="group"
                aria-label="Follow OPAC on Instagram @opac.label"
              >
                <Card variant="contactCTA">
                  <CardContent className="p-6 text-center">
                    <div className="w-12 h-12 bg-neutral-700 rounded-lg mx-auto mb-4 flex items-center justify-center group-hover:bg-neutral-600 transition-colors duration-300">
                      <InstagramIcon className="w-6 h-6 text-white" />
                    </div>
                    <h3 className="body-text-lg font-semibold mb-1">Instagram</h3>
                    <p className="text-neutral-200 text-sm">@opac.__</p>
                  </CardContent>
                </Card>
              </a>
            </motion.div>

            {/* YouTube */}
            <motion.div
              initial={{ opacity: 0, y: 40, scale: 0.95 }}
              animate={isInView ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 40, scale: 0.95 }}
              transition={{ duration: 0.8, delay: 0.5, ease: "easeOut" }}
            >
              <a
                href="https://www.youtube.com/channel/UCzN054ZKiTzEgrjxaIch3zQ"
                target="_blank"
                rel="noopener noreferrer"
                className="group"
                aria-label="Subscribe to OPAC Label on YouTube"
              >
                <Card variant="contactCTA">
                  <CardContent className="p-6 text-center">
                    <div className="w-12 h-12 bg-neutral-700 rounded-lg mx-auto mb-4 flex items-center justify-center group-hover:bg-neutral-600 transition-colors duration-300">
                      <YoutubeIcon className="w-6 h-6 text-white" />
                    </div>
                    <h3 className="body-text-lg font-semibold mb-1">YouTube</h3>
                    <p className="text-neutral-200 text-sm">@joyaboi</p>
                  </CardContent>
                </Card>
              </a>
            </motion.div>

            {/* Spotify */}
            <motion.div
              initial={{ opacity: 0, y: 40, scale: 0.95 }}
              animate={isInView ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 40, scale: 0.95 }}
              transition={{ duration: 0.8, delay: 0.6, ease: "easeOut" }}
            >
              <a
                href="https://open.spotify.com/user/3123jk5vvrcjh2pljngwtmlulhsq"
                target="_blank"
                rel="noopener noreferrer"
                className="group"
                aria-label="Listen to OPAC on Spotify"
              >
                <Card variant="contactCTA">
                  <CardContent className="p-6 text-center">
                    <div className="w-12 h-12 bg-neutral-700 rounded-lg mx-auto mb-4 flex items-center justify-center group-hover:bg-neutral-600 transition-colors duration-300">
                      <Music className="w-6 h-6 text-white" />
                    </div>
                    <h3 className="body-text-lg font-semibold mb-1">Spotify</h3>
                    <p className="text-neutral-200 text-sm">OPAC</p>
                  </CardContent>
                </Card>
              </a>
            </motion.div>

            {/* TikTok */}
            <motion.div
              initial={{ opacity: 0, y: 40, scale: 0.95 }}
              animate={isInView ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 40, scale: 0.95 }}
              transition={{ duration: 0.8, delay: 0.7, ease: "easeOut" }}
            >
              <a
                href="https://www.tiktok.com/@opacweb?_t=ZG-90RboIyLltx&_r=1"
                target="_blank"
                rel="noopener noreferrer"
                className="group"
                aria-label="Follow OPAC on TikTok"
              >
                <Card variant="contactCTA">
                  <CardContent className="p-6 text-center">
                    <div className="w-12 h-12 bg-neutral-700 rounded-lg mx-auto mb-4 flex items-center justify-center group-hover:bg-neutral-600 transition-colors duration-300">
                      <TikTokIcon className="w-6 h-6 text-white" />
                    </div>
                    <h3 className="body-text-lg font-semibold mb-1">TikTok</h3>
                    <p className="text-neutral-200 text-sm">@opacweb</p>
                  </CardContent>
                </Card>
              </a>
            </motion.div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
